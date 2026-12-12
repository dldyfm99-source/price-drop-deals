#!/usr/bin/env python3
"""
Meta Threads 자동 특가 발행 스크립트
- Supabase products에서 할인율 15% 이상이면서 최근 24시간 내 발행하지 않은 상품 1개를 선택합니다.
- Gemini API로 짧은 훅(Hook) 문구를 생성하고,
  맨 첫 줄에 대가성 문구와 내 사이트 URL을 붙여 Meta Threads API로 발행합니다.
- 발행 완료 후 products.last_posted_at 을 현재 시각으로 갱신합니다.
"""

from __future__ import annotations

import argparse
import os
import sys
import time
from datetime import datetime, timedelta, timezone
from typing import Any

import requests
from dotenv import load_dotenv

MIN_DISCOUNT_RATE = 15
POST_COOLDOWN_HOURS = 24
DEFAULT_GEMINI_MODELS = ("gemini-flash-latest", "gemini-3.8-flash", "gemini-3.6-flash")
THREADS_API_BASE = "https://graph.threads.net/v1.0"
THREADS_MAX_CHARS = 500
HTTP_TIMEOUT_SEC = 25


def load_env() -> None:
    load_dotenv(".env.local", override=False)
    load_dotenv(".env", override=False)


def require_env(name: str) -> str:
    value = os.getenv(name, "").strip()
    if not value:
        raise RuntimeError(f"필수 환경변수가 설정되지 않았습니다: {name}")
    return value


def fetch_candidate_product(supabase_url: str, service_role_key: str) -> dict[str, Any] | None:
    cutoff_iso = (datetime.now(timezone.utc) - timedelta(hours=POST_COOLDOWN_HOURS)).isoformat()

    resp = requests.get(
        f"{supabase_url.rstrip('/')}/rest/v1/products",
        headers={
            "apikey": service_role_key,
            "Authorization": f"Bearer {service_role_key}",
        },
        params={
            "select": "id,name,category,platform,avg_price_30d,current_price,lowest_price_all_time,discount_rate,affiliate_url,badge_note,last_posted_at",
            "is_active": "eq.true",
            "discount_rate": f"gte.{MIN_DISCOUNT_RATE}",
            "or": f"(last_posted_at.is.null,last_posted_at.lt.{cutoff_iso})",
            "order": "discount_rate.desc,updated_at.desc",
            "limit": "1",
        },
        timeout=HTTP_TIMEOUT_SEC,
    )
    resp.raise_for_status()
    rows = resp.json()
    return rows[0] if rows else None


def mark_product_posted(supabase_url: str, service_role_key: str, product_id: str) -> None:
    now_iso = datetime.now(timezone.utc).isoformat()
    resp = requests.patch(
        f"{supabase_url.rstrip('/')}/rest/v1/products",
        headers={
            "apikey": service_role_key,
            "Authorization": f"Bearer {service_role_key}",
            "Content-Type": "application/json",
            "Prefer": "return=minimal",
        },
        params={"id": f"eq.{product_id}"},
        json={"last_posted_at": now_iso},
        timeout=HTTP_TIMEOUT_SEC,
    )
    resp.raise_for_status()


def generate_hook_with_gemini(product: dict[str, Any], gemini_api_key: str) -> str:
    custom_model = os.getenv("GEMINI_MODEL", "").strip()
    candidate_models = (
        [custom_model, *DEFAULT_GEMINI_MODELS]
        if custom_model
        else list(DEFAULT_GEMINI_MODELS)
    )
    savings = max(0, int(product["avg_price_30d"]) - int(product["current_price"]))

    prompt = f"""
너는 한국인 대상 실시간 특가 알림 채널의 카피라이터야.
아래 상품 정보를 보고 스레드(Threads)에서 시선을 끄는 짧은 훅(Hook) 문구를 작성해 줘.

[상품 정보]
- 상품명: {product["name"]}
- 플랫폼: {product["platform"]}
- 카테고리: {product["category"]}
- 30일 평균가: {int(product["avg_price_30d"]):,}원
- 현재가: {int(product["current_price"]):,}원
- 역대 최저가: {int(product["lowest_price_all_time"]):,}원
- 할인율: -{int(product["discount_rate"])}% (평균 대비 {savings:,}원 절약)

[작성 규칙]
1. 자연스러운 한국어 구어체로 2~3줄, 공백 포함 130자 이내로 작성할 것.
2. 마크다운 기호(**, # 등)나 해시태그는 절대 쓰지 말 것.
3. 대가성 광고 문구나 URL은 내가 따로 붙일 것이므로 넣지 말 것.
4. 가격 하락 폭과 생활 밀착 혜택을 강조하되 과장된 허위 표현은 피할 것.
5. 문구 본문만 바로 출력할 것.
""".strip()

    last_err: Exception | None = None
    for model in candidate_models:
        endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        try:
            resp = requests.post(
                endpoint,
                headers={
                    "x-goog-api-key": gemini_api_key,
                    "Content-Type": "application/json",
                },
                json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {
                        "temperature": 0.7,
                        "maxOutputTokens": 220,
                    },
                },
                timeout=HTTP_TIMEOUT_SEC,
            )
            resp.raise_for_status()
            data = resp.json()
            candidates = data.get("candidates") or []
            parts = candidates[0]["content"]["parts"] if candidates else []
            hook = "".join(str(p.get("text") or "") for p in parts).strip()
            if hook:
                print(f"[post_threads] Gemini 훅 생성 성공 (model={model})")
                return hook
        except Exception as exc:
            last_err = exc

    print(f"[post_threads] Gemini API 호출 경고(기본 문구로 대체): {last_err}", file=sys.stderr)

    # Gemini 호출 실패 시 안전한 기본 훅 문구
    return (
        f"지금 {product['platform']}에서 {product['name']} 가격이 "
        f"최근 30일 평균보다 {int(product['discount_rate'])}%나 빠졌어요! "
        f"({savings:,}원 절약 찬스)"
    )


def build_threads_post_text(product: dict[str, Any], hook: str, site_url: str) -> str:
    clean_site_url = site_url.strip().rstrip("/")
    avg_price = int(product["avg_price_30d"])
    curr_price = int(product["current_price"])
    discount_rate = int(product["discount_rate"])

    # 맨 첫 줄: 대가성 문구 + 내 사이트 URL 고정
    first_line = (
        f"[광고] 쿠팡 파트너스·토스쇼핑 활동으로 일정 수수료를 제공받습니다 · {clean_site_url}"
    )

    price_block = (
        f"🔥 {product['name']}\n"
        f"📉 30일 평균 {avg_price:,}원 → 현재 {curr_price:,}원 (-{discount_rate}%)\n"
        f"📊 가격 그래프 & 최저가 바로가기: {clean_site_url}"
    )

    full_text = f"{first_line}\n\n{hook.strip()}\n\n{price_block}"

    if len(full_text) <= THREADS_MAX_CHARS:
        return full_text

    # 500자 제한 초과 시 hook을 안전하게 축약
    overhead = len(first_line) + len(price_block) + 4
    allowed_hook_len = max(20, THREADS_MAX_CHARS - overhead - 1)
    trimmed_hook = hook.strip()[:allowed_hook_len].rstrip() + "…"
    return f"{first_line}\n\n{trimmed_hook}\n\n{price_block}"[:THREADS_MAX_CHARS]


def resolve_threads_user_id(access_token: str) -> str:
    env_user_id = os.getenv("THREADS_USER_ID", "").strip()
    if env_user_id:
        return env_user_id

    resp = requests.get(
        f"{THREADS_API_BASE}/me",
        params={"fields": "id,username", "access_token": access_token},
        timeout=HTTP_TIMEOUT_SEC,
    )
    resp.raise_for_status()
    data = resp.json()
    user_id = str(data.get("id") or "").strip()
    if not user_id:
        raise RuntimeError(f"Threads User ID 자동 조회 실패: {resp.text}")
    print(f"[post_threads] Threads User ID 자동 조회 완료: {user_id} (@{data.get('username', '')})")
    return user_id


def publish_to_threads(user_id: str, access_token: str, text: str) -> str:
    # Step 1: 텍스트 미디어 컨테이너 생성
    create_resp = requests.post(
        f"{THREADS_API_BASE}/{user_id}/threads",
        data={
            "media_type": "TEXT",
            "text": text,
            "access_token": access_token,
        },
        timeout=HTTP_TIMEOUT_SEC,
    )
    create_resp.raise_for_status()
    creation_id = create_resp.json().get("id")
    if not creation_id:
        raise RuntimeError(f"Threads 컨테이너 생성 실패: {create_resp.text}")

    # Meta Threads API 권장 대기 시간
    time.sleep(2)

    # Step 2: 컨테이너 게시
    publish_resp = requests.post(
        f"{THREADS_API_BASE}/{user_id}/threads_publish",
        data={
            "creation_id": creation_id,
            "access_token": access_token,
        },
        timeout=HTTP_TIMEOUT_SEC,
    )
    publish_resp.raise_for_status()
    published_id = publish_resp.json().get("id")
    if not published_id:
        raise RuntimeError(f"Threads 게시 실패: {publish_resp.text}")
    return str(published_id)


def run(dry_run: bool = False) -> None:
    load_env()

    supabase_url = os.getenv("SUPABASE_URL") or require_env("NEXT_PUBLIC_SUPABASE_URL")
    supabase_service_key = require_env("SUPABASE_SERVICE_ROLE_KEY")
    gemini_api_key = require_env("GEMINI_API_KEY")
    site_url = require_env("SITE_URL")

    product = fetch_candidate_product(supabase_url, supabase_service_key)
    if not product:
        print("[post_threads] 발행 대상 상품 없음 (할인율 15% 이상 & 최근 24시간 미발행 조건).")
        return

    print(
        f"[post_threads] 발행 후보 선택: {product['name']} "
        f"(-{product['discount_rate']}%, {int(product['current_price']):,}원)"
    )

    hook = generate_hook_with_gemini(product, gemini_api_key)
    post_text = build_threads_post_text(product, hook, site_url)

    print("----- 스레드 발행 미리보기 -----")
    print(post_text)
    print(f"----- 총 {len(post_text)}자 -----")

    if dry_run:
        print("[post_threads] --dry-run 모드이므로 실제 발행 및 last_posted_at 갱신을 생략합니다.")
        return

    threads_access_token = require_env("THREADS_ACCESS_TOKEN")
    threads_user_id = resolve_threads_user_id(threads_access_token)

    published_id = publish_to_threads(threads_user_id, threads_access_token, post_text)
    mark_product_posted(supabase_url, supabase_service_key, product["id"])
    print(f"[post_threads] 스레드 발행 성공! (post_id={published_id}, last_posted_at 갱신 완료)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Gemini + Meta Threads 특가 자동 발행 스크립트")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="실제 Threads에 올리지 않고 생성된 문구만 출력합니다.",
    )
    args = parser.parse_args()
    run(dry_run=args.dry_run)


if __name__ == "__main__":
    main()
