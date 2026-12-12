#!/usr/bin/env python3
"""
쿠팡파트너스 Open API 특가 수집기
- 호출마다 0.5초 딜레이를 두고 골드박스 및 카테고리별 베스트 상품을 조회합니다.
- Supabase price_logs의 최근 30일 평균가와 비교해 15% 이상 하락한 상품을
  is_active=True 로 노출(products)하고 가격 이력(price_logs)을 누적 저장합니다.
"""

from __future__ import annotations

import argparse
import hashlib
import hmac
import os
import re
import sys
import time
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import urlencode

import requests
from dotenv import load_dotenv

COUPANG_API_DOMAIN = "https://api-gateway.coupang.com"
COUPANG_CALL_DELAY_SEC = 0.5
MIN_DISCOUNT_RATE = 15
PRICE_LOG_MIN_INTERVAL_HOURS = 6
HTTP_TIMEOUT_SEC = 20

# 쿠팡 파트너스 베스트 카테고리 ID -> 사이트 카테고리 매핑
COUPANG_CATEGORIES: list[tuple[int, str]] = [
    (1014, "생필품"),      # 생활용품(화장지/세제/생필품)
    (1016, "가전/디지털"),  # 가전디지털
    (1012, "식품"),        # 식품
    (1015, "생활용품"),    # 홈인테리어/생활용품
]


def load_env() -> None:
    load_dotenv(".env.local", override=False)
    load_dotenv(".env", override=False)


def require_env(name: str) -> str:
    value = os.getenv(name, "").strip()
    if not value:
        raise RuntimeError(f"필수 환경변수가 설정되지 않았습니다: {name}")
    return value


NOISY_PRODUCT_PATTERNS = [
    re.compile(r"(입장권|이용권|티켓|교환권|금액권|예약권|숙박권|패키지권|뷔페권)", re.IGNORECASE),
    re.compile(r"^[♥♡★☆※\s]*스탠다드\s*$"),
    re.compile(r"^[A-Za-z]?[0-9]{1,2}\.\s*.*(입장권|이용권|한정수량)"),
]

FOOD_KEYWORDS = [
    "로켓프레시", "냉동", "김치", "묵은지", "쭈꾸미", "사과", "딸기", "과일",
    "마늘", "깻잎", "두부", "구운란", "대란", "계란", "달걀", "숙주", "콩나물",
    "오이", "알배기", "양배추", "양파", "대파", "청경채", "고추", "버섯", "파프리카",
    "감자", "고구마", "식빵", "빵", "크래커", "주스", "두유", "우유", "요거트",
    "생수", "샘물", "보리", "탄산", "음료", "흰밥", "햇반", "육개장", "캐모마일",
    "만두", "라면", "과자", "고기", "삼겹살", "닭가슴살", "간식", "식품", "커피원두",
    "믹스커피", "캡슐커피", "차류", "티백", "건강식품",
]

NON_FOOD_OVERRIDES = [
    "커피머신", "정수기", "에그찜기", "전자레인지", "주방저울", "트레이", "에어프라이어",
]

ESSENTIALS_KEYWORDS = [
    "화장지", "휴지", "물티슈", "기저귀", "마스크", "바디워시", "샴푸", "린스",
    "치약", "칫솔", "세제", "섬유유연제", "건전지", "핫팩", "지퍼백", "롤백", "위생백",
    "생필품",
]

ELECTRONICS_KEYWORDS = [
    "가전", "디지털", "컴퓨터", "모바일", "이어폰", "에어팟", "버즈", "노트북", "tv",
    "청소기", "충전기", "어댑터", "멀티탭", "마우스", "키보드", "가습기", "고데기",
    "전자레인지", "커피머신", "에그찜기", "usb", "전기요",
]


def is_noisy_product(name: str) -> bool:
    clean = (name or "").strip()
    if not clean:
        return True
    for pattern in NOISY_PRODUCT_PATTERNS:
        if pattern.search(clean):
            return True
    meaningful = re.sub(r"[^가-힣a-zA-Z0-9]", "", clean)
    return len(meaningful) <= 4


def infer_site_category(
    product_name: str, category_name: str = "", fallback: str = "생활용품"
) -> str:
    combined = f"{product_name or ''} {category_name or ''}".lower()

    if any(k in combined for k in NON_FOOD_OVERRIDES):
        if any(k in combined for k in ["트레이", "주방저울"]):
            return "생활용품"
        return "가전/디지털"

    if any(k in combined for k in FOOD_KEYWORDS):
        return "식품"

    if any(k in combined for k in ELECTRONICS_KEYWORDS):
        return "가전/디지털"

    if any(k in combined for k in ESSENTIALS_KEYWORDS):
        return "생필품"

    return fallback


def extract_original_price(item: dict[str, Any], current_price: int) -> int | None:
    for field in ("originalPrice", "listPrice", "basePrice", "saleOriginalPrice"):
        raw = item.get(field)
        if raw is None:
            continue
        try:
            val = int(round(float(raw)))
            if val > current_price:
                return val
        except (TypeError, ValueError):
            continue

    # API가 정가 대신 할인율(discountRate)을 내려주는 경우 역산
    for rate_field in ("discountRate", "saleDiscountRate"):
        raw_rate = item.get(rate_field)
        if raw_rate is None:
            continue
        try:
            rate = float(raw_rate)
            if 1 <= rate < 95:
                estimated = int(round(current_price / (1 - rate / 100.0) / 10.0) * 10)
                if estimated > current_price:
                    return estimated
        except (TypeError, ValueError):
            continue

    return None


class CoupangPartnersClient:
    def __init__(self, access_key: str, secret_key: str, sub_id: str = "") -> None:
        self.access_key = access_key
        self.secret_key = secret_key
        self.sub_id = sub_id
        self.session = requests.Session()
        self._last_call_ts = 0.0

    def _build_auth_header(self, method: str, path: str, query: str) -> str:
        signed_date = datetime.now(timezone.utc).strftime("%y%m%dT%H%M%SZ")
        message = f"{signed_date}{method.upper()}{path}{query}"
        signature = hmac.new(
            self.secret_key.encode("utf-8"),
            message.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()
        return (
            f"CEA algorithm=HmacSHA256, access-key={self.access_key}, "
            f"signed-date={signed_date}, signature={signature}"
        )

    def _respect_rate_limit(self) -> None:
        elapsed = time.monotonic() - self._last_call_ts
        if elapsed < COUPANG_CALL_DELAY_SEC:
            time.sleep(COUPANG_CALL_DELAY_SEC - elapsed)

    def get(self, path: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
        self._respect_rate_limit()

        clean_params = {
            k: v for k, v in (params or {}).items() if v is not None and v != ""
        }
        if self.sub_id and "subId" not in clean_params:
            clean_params["subId"] = self.sub_id

        query = urlencode(clean_params)
        url = f"{COUPANG_API_DOMAIN}{path}"
        if query:
            url = f"{url}?{query}"

        headers = {
            "Authorization": self._build_auth_header("GET", path, query),
            "Content-Type": "application/json;charset=UTF-8",
        }

        response = self.session.get(url, headers=headers, timeout=HTTP_TIMEOUT_SEC)
        self._last_call_ts = time.monotonic()
        # 호출 후에도 명시적으로 0.5초 딜레이 보장
        time.sleep(COUPANG_CALL_DELAY_SEC)

        response.raise_for_status()
        return response.json()

    def fetch_goldbox(self) -> list[dict[str, Any]]:
        path = "/v2/providers/affiliate_open_api/apis/openapi/v1/products/goldbox"
        payload = self.get(path, {"imageSize": "512x512"})
        items = payload.get("data") or []
        return items if isinstance(items, list) else []

    def fetch_best_category(self, category_id: int, limit: int = 20) -> list[dict[str, Any]]:
        path = f"/v2/providers/affiliate_open_api/apis/openapi/v1/products/bestcategories/{category_id}"
        payload = self.get(path, {"limit": limit, "imageSize": "512x512"})
        items = payload.get("data") or []
        return items if isinstance(items, list) else []


class SupabaseAdminClient:
    def __init__(self, url: str, service_role_key: str) -> None:
        self.base_url = url.rstrip("/")
        self.session = requests.Session()
        self.session.headers.update(
            {
                "apikey": service_role_key,
                "Authorization": f"Bearer {service_role_key}",
                "Content-Type": "application/json",
            }
        )

    def get_existing_product(self, platform: str, external_id: str) -> dict[str, Any] | None:
        resp = self.session.get(
            f"{self.base_url}/rest/v1/products",
            params={
                "select": "id,avg_price_30d,current_price,lowest_price_all_time,is_active",
                "platform": f"eq.{platform}",
                "external_id": f"eq.{external_id}",
                "limit": "1",
            },
            timeout=HTTP_TIMEOUT_SEC,
        )
        resp.raise_for_status()
        rows = resp.json()
        return rows[0] if rows else None

    def get_recent_price_logs(self, product_id: str, days: int = 30) -> list[dict[str, Any]]:
        since_iso = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
        resp = self.session.get(
            f"{self.base_url}/rest/v1/price_logs",
            params={
                "select": "price,recorded_at",
                "product_id": f"eq.{product_id}",
                "recorded_at": f"gte.{since_iso}",
                "order": "recorded_at.asc",
            },
            timeout=HTTP_TIMEOUT_SEC,
        )
        resp.raise_for_status()
        return resp.json()

    def insert_product(self, record: dict[str, Any]) -> dict[str, Any]:
        resp = self.session.post(
            f"{self.base_url}/rest/v1/products",
            headers={"Prefer": "return=representation"},
            json=record,
            timeout=HTTP_TIMEOUT_SEC,
        )
        resp.raise_for_status()
        return resp.json()[0]

    def update_product(self, product_id: str, record: dict[str, Any]) -> dict[str, Any]:
        resp = self.session.patch(
            f"{self.base_url}/rest/v1/products",
            params={"id": f"eq.{product_id}"},
            headers={"Prefer": "return=representation"},
            json=record,
            timeout=HTTP_TIMEOUT_SEC,
        )
        resp.raise_for_status()
        return resp.json()[0]

    def insert_price_log(self, product_id: str, price: int) -> None:
        resp = self.session.post(
            f"{self.base_url}/rest/v1/price_logs",
            json={
                "product_id": product_id,
                "price": price,
                "recorded_at": datetime.now(timezone.utc).isoformat(),
            },
            timeout=HTTP_TIMEOUT_SEC,
        )
        resp.raise_for_status()


def should_append_price_log(logs: list[dict[str, Any]], current_price: int) -> bool:
    if not logs:
        return True
    last_log = logs[-1]
    if int(last_log["price"]) != current_price:
        return True
    last_ts = datetime.fromisoformat(last_log["recorded_at"].replace("Z", "+00:00"))
    elapsed = datetime.now(timezone.utc) - last_ts
    return elapsed >= timedelta(hours=PRICE_LOG_MIN_INTERVAL_HOURS)


def build_badge_note(
    item: dict[str, Any], is_all_time_low: bool, is_goldbox: bool = False
) -> str | None:
    if is_all_time_low:
        return "역대 최저가"
    if is_goldbox:
        return "골드박스"
    if item.get("isRocket"):
        return "로켓배송"
    if item.get("isFreeShipping"):
        return "무료배송"
    return None


def collect_and_sync(dry_run: bool = False) -> None:
    load_env()

    coupang_access = require_env("COUPANG_ACCESS_KEY")
    coupang_secret = require_env("COUPANG_SECRET_KEY")
    coupang_sub_id = os.getenv("COUPANG_SUB_ID", "").strip()

    supabase_url = os.getenv("SUPABASE_URL") or require_env("NEXT_PUBLIC_SUPABASE_URL")
    supabase_service_key = require_env("SUPABASE_SERVICE_ROLE_KEY")

    coupang = CoupangPartnersClient(coupang_access, coupang_secret, coupang_sub_id)
    supabase = SupabaseAdminClient(supabase_url, supabase_service_key)

    # 1) 쿠팡 골드박스 + 카테고리 베스트 조회 (중복 productId 제거)
    collected: dict[str, tuple[dict[str, Any], str, bool]] = {}

    print("[collect_deals] 쿠팡 골드박스 특가 조회 시작...")
    try:
        for item in coupang.fetch_goldbox():
            pid = str(item.get("productId") or "").strip()
            pname = str(item.get("productName") or "").strip()
            if pid and pid not in collected and not is_noisy_product(pname):
                cat = infer_site_category(pname, str(item.get("categoryName") or ""))
                collected[pid] = (item, cat, True)
    except Exception as exc:
        print(f"[collect_deals] 골드박스 조회 경고: {exc}", file=sys.stderr)

    for cat_id, site_category in COUPANG_CATEGORIES:
        print(f"[collect_deals] 쿠팡 베스트 카테고리({cat_id} -> {site_category}) 조회 중...")
        try:
            for item in coupang.fetch_best_category(cat_id, limit=20):
                pid = str(item.get("productId") or "").strip()
                pname = str(item.get("productName") or "").strip()
                if pid and pid not in collected and not is_noisy_product(pname):
                    refined_cat = infer_site_category(
                        pname, str(item.get("categoryName") or ""), fallback=site_category
                    )
                    collected[pid] = (item, refined_cat, False)
        except Exception as exc:
            print(f"[collect_deals] 카테고리 {cat_id} 조회 경고: {exc}", file=sys.stderr)

    print(f"[collect_deals] 총 {len(collected)}개 고유 상품 수집 완료. 30일 평균가 대비 분석 시작...")

    active_deals_count = 0
    tracked_count = 0
    logs_inserted = 0

    for external_id, (item, site_category, is_goldbox) in collected.items():
        name = str(item.get("productName") or "").strip()
        thumbnail_url = str(item.get("productImage") or "").strip()
        affiliate_url = str(item.get("productUrl") or "").strip()

        try:
            current_price = int(round(float(item.get("productPrice") or 0)))
        except (TypeError, ValueError):
            continue

        if not name or not affiliate_url or current_price <= 0:
            continue

        existing = supabase.get_existing_product("쿠팡", external_id)
        logs = supabase.get_recent_price_logs(existing["id"], days=30) if existing else []
        original_price = extract_original_price(item, current_price)

        # 최근 30일 평균가 계산
        if logs:
            avg_price_30d = int(round(sum(int(row["price"]) for row in logs) / len(logs)))
        else:
            avg_price_30d = current_price

        # 할인율 계산: 30일 평균가 하락 우선, 30일 데이터 없으면 정가 대비 할인율 계산
        if len(logs) >= 2 and avg_price_30d > current_price:
            discount_rate = min(
                99, max(0, int(round((avg_price_30d - current_price) / avg_price_30d * 100)))
            )
        elif original_price and original_price > current_price:
            discount_rate = min(
                99, max(0, int(round((original_price - current_price) / original_price * 100)))
            )
        else:
            discount_rate = 0

        prev_lowest = (
            int(existing["lowest_price_all_time"])
            if existing and existing.get("lowest_price_all_time")
            else current_price
        )
        lowest_price_all_time = min(prev_lowest, current_price)
        is_drop_deal = discount_rate >= MIN_DISCOUNT_RATE
        badge_note = build_badge_note(
            item,
            is_all_time_low=(is_drop_deal and current_price <= lowest_price_all_time),
            is_goldbox=is_goldbox,
        )

        record = {
            "external_id": external_id,
            "name": name,
            "category": site_category,
            "platform": "쿠팡",
            "thumbnail_url": thumbnail_url or "/images/samdasoo-water.svg",
            "original_price": original_price,
            "avg_price_30d": avg_price_30d,
            "current_price": current_price,
            "lowest_price_all_time": lowest_price_all_time,
            "discount_rate": discount_rate,
            "affiliate_url": affiliate_url,
            "badge_note": badge_note,
            # 수집된 골드박스·베스트 특가는 웹사이트에 바로 노출 (스레드 발행은 discount_rate >= 15만 유지)
            "is_active": True,
        }

        if dry_run:
            if is_drop_deal:
                print(
                    f"  [DRY-RUN 급락특가] -{discount_rate}% | {name[:40]} | "
                    f"평균 {avg_price_30d:,}원 -> 현재 {current_price:,}원"
                )
                active_deals_count += 1
            tracked_count += 1
            continue

        if existing:
            saved = supabase.update_product(existing["id"], record)
        else:
            saved = supabase.insert_product(record)

        tracked_count += 1
        if is_drop_deal:
            active_deals_count += 1
            print(
                f"  [급락특가 저장] -{discount_rate}% | {name[:40]} | "
                f"평균 {avg_price_30d:,}원 -> 현재 {current_price:,}원"
            )

        if should_append_price_log(logs, current_price):
            supabase.insert_price_log(saved["id"], current_price)
            logs_inserted += 1

    print(
        f"[collect_deals] 완료: 총 {tracked_count}건 추적, "
        f"15% 이상 급락 특가 {active_deals_count}건 활성화, "
        f"가격 로그 {logs_inserted}건 기록"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="쿠팡파트너스 급락 특가 수집 스크립트")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="DB에 저장하지 않고 콘솔에만 결과를 출력합니다.",
    )
    args = parser.parse_args()
    collect_and_sync(dry_run=args.dry_run)


if __name__ == "__main__":
    main()
