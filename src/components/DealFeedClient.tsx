"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownWideNarrow,
  Bell,
  Check,
  Database,
  ExternalLink,
  Flame,
  Link2,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  CATEGORIES,
  Category,
  PLATFORM_FILTERS,
  POPULAR_KEYWORDS,
  PlatformFilter,
  Product,
  SORT_OPTIONS,
  SortOption,
  getProductPricing,
} from "@/data/products";
import { fetchProductsFromSupabase } from "@/lib/deals";
import ProductCard from "./ProductCard";
import PriceChartModal from "./PriceChartModal";
import TopDealsSection from "./TopDealsSection";

type LoadState =
  | { status: "loading" }
  | { status: "not_configured" }
  | { status: "error"; message: string }
  | { status: "ready" };

const SHARE_SHORT_URL = "https://is.gd/sajagu99";
const THREADS_CHANNEL_URL = "https://www.threads.com/@sajagu99";

export default function DealFeedClient() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category>("전체");
  const [selectedPlatform, setSelectedPlatform] =
    useState<PlatformFilter>("전체");
  const [sortBy, setSortBy] = useState<SortOption>("discount");
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  const [copiedLink, setCopiedLink] = useState(false);
  const [alertModalOpen, setAlertModalOpen] = useState(false);

  const loadProducts = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setIsRefreshing(true);
    } else {
      setLoadState({ status: "loading" });
    }

    const result = await fetchProductsFromSupabase();

    if (result.status === "not_configured") {
      setProducts([]);
      setLoadState({ status: "not_configured" });
    } else if (result.status === "error") {
      setProducts([]);
      setLoadState({ status: "error", message: result.message });
    } else {
      setProducts(result.products);
      setLoadState({ status: "ready" });
    }

    setIsRefreshing(false);
  }, []);

  useEffect(() => {
    void loadProducts(false);
  }, [loadProducts]);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(SHARE_SHORT_URL);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = SHARE_SHORT_URL;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2200);
  }, []);

  // Top 3 biggest price drops (or top Goldbox deals when all are 0%)
  const top3Products = useMemo(() => {
    return [...products]
      .sort((a, b) => {
        const pa = getProductPricing(a);
        const pb = getProductPricing(b);
        if (pb.discountRate !== pa.discountRate) {
          return pb.discountRate - pa.discountRate;
        }
        if (pb.savingsAmount !== pa.savingsAmount) {
          return pb.savingsAmount - pa.savingsAmount;
        }
        const aGold = a.badgeNote === "골드박스" ? 1 : 0;
        const bGold = b.badgeNote === "골드박스" ? 1 : 0;
        if (bGold !== aGold) return bGold - aGold;
        return (
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      })
      .slice(0, 3);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = products.filter((product) => {
      const matchesCategory =
        selectedCategory === "전체" || product.category === selectedCategory;
      const matchesPlatform =
        selectedPlatform === "전체" || product.platform === selectedPlatform;
      const matchesQuery =
        query.length === 0 ||
        product.name.toLowerCase().includes(query) ||
        product.platform.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        (query === "과일" &&
          /(사과|딸기|귤|배|포도|바나나|토마토|복숭아|오렌지|블루베리|샤인머스캣)/.test(
            product.name
          ));

      return matchesCategory && matchesPlatform && matchesQuery;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "discount") {
        const pa = getProductPricing(a);
        const pb = getProductPricing(b);
        if (pb.discountRate !== pa.discountRate) {
          return pb.discountRate - pa.discountRate;
        }
        if (pb.savingsAmount !== pa.savingsAmount) {
          return pb.savingsAmount - pa.savingsAmount;
        }
        const aGold = a.badgeNote === "골드박스" ? 1 : 0;
        const bGold = b.badgeNote === "골드박스" ? 1 : 0;
        if (bGold !== aGold) return bGold - aGold;
        return (
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      }
      if (sortBy === "latest") {
        return (
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      }
      return a.currentPrice - b.currentPrice;
    });
  }, [products, searchQuery, selectedCategory, selectedPlatform, sortBy]);

  const showTop3 =
    loadState.status === "ready" &&
    top3Products.length > 0 &&
    searchQuery.trim().length === 0 &&
    selectedCategory === "전체" &&
    selectedPlatform === "전체";

  return (
    <div className="felt-canvas min-h-screen pb-16">
      {/* 1. 최상단 고정 바 (sticky top-0) - 코코아 펠트 리본 */}
      <div className="sticky top-0 z-50 w-full border-b-2 border-dashed border-[#6d523e] bg-[#3d2b1f]/95 px-3 py-2 text-center text-[11px] leading-snug text-[#f7eee2] backdrop-blur-sm sm:text-xs">
        <p className="mx-auto max-w-5xl">
          [광고] 쿠팡 파트너스 및 토스쇼핑 쉐어링크 활동의 일환으로, 링크 구매 시 일정액의 수수료를 제공받습니다.
        </p>
      </div>

      {/* 2. 상단 펠트 브랜드 헤더 */}
      <header className="felt-header">
        <div className="mx-auto max-w-5xl px-4 pt-4 pb-3.5 sm:px-6 sm:pt-5">
          {/* Mascot & Brand Title Row + Right Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 sm:gap-3.5">
              {/* Needle-felted Sajagu Mascot Medallion */}
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-dashed border-[#d99d62] bg-[#f6f1e7] p-0.5 shadow-[0_4px_10px_rgba(145,92,42,0.18)] sm:h-16 sm:w-16">
                <img
                  src="/images/sajagu-felt.jpg"
                  alt="사자구 양모 펠트 마스코트"
                  className="h-full w-full rounded-xl object-cover"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="felt-patch-honey font-display inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] text-white">
                    <Sparkles className="h-3 w-3" />
                    사자구 특가 공방
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#eab5b2] bg-[#fdf0ef] px-2 py-0.5 text-[10px] font-extrabold text-[#c83d37]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#d34942]" />
                    LIVE
                  </span>
                </div>
                <h1 className="font-display mt-1 text-xl text-[#3a291e] sm:text-2xl">
                  실시간 가격 급락 특가
                </h1>
                <p className="text-[11px] font-medium text-[#7b6654] sm:text-xs">
                  사자구가 30분마다 골라오는 쿠팡·토스 최저가 핫딜
                </p>
              </div>
            </div>

            {/* Header Utility Buttons: 링크 복사 / 급락 알림방 / 새로고침 */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                aria-label="사이트 링크 복사"
                className="felt-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#2f7a49]" />
                    <span className="text-[#2f7a49]">복사됨!</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5 text-[#8c6b4f]" />
                    <span>링크 복사</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setAlertModalOpen(true)}
                aria-label="급락 알림방 안내"
                className="felt-patch-honey inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold text-white transition-transform hover:brightness-95 active:translate-y-0.5"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>급락 알림방</span>
              </button>

              <button
                type="button"
                onClick={() => void loadProducts(true)}
                disabled={isRefreshing || loadState.status === "loading"}
                aria-label="특가 목록 새로고침"
                className="felt-btn-secondary inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    isRefreshing || loadState.status === "loading"
                      ? "animate-spin"
                      : ""
                  }`}
                />
                <span className="hidden sm:inline">새로고침</span>
              </button>
            </div>
          </div>

          {/* Stitched Felt Search Input */}
          <div className="relative mt-4">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#9c846f]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="사자구에게 상품 찾아달라기 (예: 에어팟, 생수, 과일, 핫팩)"
              aria-label="상품명 검색"
              className="felt-input w-full rounded-2xl py-2.5 pr-10 pl-10.5 text-sm font-medium text-[#3a291e] placeholder:text-[#a6907b] transition-all focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="검색어 지우기"
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-full bg-[#efe5d5] p-1 text-[#7b6654] hover:bg-[#e3d3bc] hover:text-[#3a291e]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* 4-A. 인기 키워드 칩 (1-Click Quick Search) */}
          <div
            aria-label="인기 검색 키워드"
            className="no-scrollbar -mx-4 mt-2.5 flex items-center gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0"
          >
            <span className="shrink-0 text-[11px] font-bold text-[#9c846f]">
              인기
            </span>
            {POPULAR_KEYWORDS.map((keyword) => {
              const isActive =
                searchQuery.trim().toLowerCase() === keyword.toLowerCase();
              return (
                <button
                  key={keyword}
                  type="button"
                  onClick={() => setSearchQuery(isActive ? "" : keyword)}
                  className={`shrink-0 cursor-pointer rounded-full border border-dashed px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    isActive
                      ? "border-[#d34942] bg-[#fdeae8] text-[#c83d37]"
                      : "border-[#dfd1bc] bg-[#fffdf8] text-[#6d5745] hover:border-[#c8b295] hover:bg-[#f6efe3]"
                  }`}
                >
                  #{keyword}
                </button>
              );
            })}
          </div>

          {/* 4-B. 가로 스크롤 카테고리 탭 + 플랫폼 필터(전체/쿠팡/토스) */}
          <div className="mt-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <nav
              aria-label="카테고리 선택"
              className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:px-0"
            >
              {CATEGORIES.map((category) => {
                const isSelected = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`font-display shrink-0 cursor-pointer rounded-2xl px-4 py-1.5 text-sm transition-all ${
                      isSelected
                        ? "felt-patch-cocoa text-[#fffaf2]"
                        : "border border-dashed border-[#d8c6ae] bg-[#f4ece0] text-[#6d5745] hover:bg-[#ebe0ce]"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </nav>

            {/* Platform Filter Pills (전체 / 쿠팡 / 토스) */}
            <div
              role="group"
              aria-label="플랫폼 필터"
              className="inline-flex w-fit items-center gap-1 rounded-2xl border-2 border-dashed border-[#dfd1bc] bg-[#fffdf8] p-1"
            >
              {PLATFORM_FILTERS.map((platform) => {
                const active = selectedPlatform === platform;
                return (
                  <button
                    key={platform}
                    type="button"
                    onClick={() => setSelectedPlatform(platform)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-colors sm:text-xs ${
                      active
                        ? platform === "쿠팡"
                          ? "bg-[#fbe9e8] text-[#c33c36]"
                          : platform === "토스"
                            ? "bg-[#e9f2fc] text-[#2860b5]"
                            : "bg-[#4a3525] text-[#fffaf2]"
                        : "text-[#7b6654] hover:bg-[#f5ede0] hover:text-[#3a291e]"
                    }`}
                  >
                    {platform === "쿠팡" && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#d34942]" />
                    )}
                    {platform === "토스" && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2860b5]" />
                    )}
                    {platform}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Main Feed */}
      <main className="mx-auto max-w-5xl px-4 pt-5 sm:px-6 sm:pt-6">
        {/* 2. 오늘의 급락 TOP 3 하이라이트 섹션 */}
        {showTop3 && (
          <TopDealsSection
            products={top3Products}
            onOpenChart={(item) => setActiveProduct(item)}
          />
        )}

        {/* Toolbar: Count + Sort */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#6e5846] sm:text-sm">
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-[#d34942]" />총{" "}
              <strong className="font-display text-base text-[#3a291e]">
                {filteredProducts.length}
              </strong>
              개 특가
            </span>
            {loadState.status === "ready" && (
              <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#a9cfb4] bg-[#ebf6ee] px-2.5 py-0.5 text-[10px] font-bold text-[#2f7a49]">
                <Database className="h-3 w-3" />
                실시간 연동
              </span>
            )}
          </div>

          {/* Stitched Felt Sort Toggle */}
          <div
            role="group"
            aria-label="정렬 기준"
            className="flex items-center gap-1 rounded-2xl border-2 border-dashed border-[#dfd1bc] bg-[#fffdf8] p-1 shadow-[0_2px_6px_rgba(88,61,35,0.05)]"
          >
            <ArrowDownWideNarrow className="ml-1.5 hidden h-3.5 w-3.5 text-[#9c846f] sm:block" />
            {SORT_OPTIONS.map((option) => {
              const active = sortBy === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setSortBy(option.value)}
                  className={`cursor-pointer rounded-xl px-2.5 py-1 text-[11px] font-bold transition-colors sm:text-xs ${
                    active
                      ? "bg-[#fbe9e8] text-[#c83d37]"
                      : "text-[#7b6654] hover:bg-[#f5ede0] hover:text-[#3a291e]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading Skeleton */}
        {loadState.status === "loading" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="felt-card p-4">
                <div className="flex gap-3.5 sm:flex-col">
                  <div className="h-28 w-28 shrink-0 animate-pulse rounded-2xl bg-[#ede4d6] sm:aspect-square sm:h-auto sm:w-full" />
                  <div className="flex-1 space-y-2.5 py-1">
                    <div className="h-4 w-24 animate-pulse rounded-lg bg-[#ede4d6]" />
                    <div className="h-4 w-full animate-pulse rounded-lg bg-[#ede4d6]" />
                    <div className="h-4 w-3/4 animate-pulse rounded-lg bg-[#ede4d6]" />
                    <div className="mt-3 h-6 w-28 animate-pulse rounded-lg bg-[#ede4d6]" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Not Configured State */}
        {loadState.status === "not_configured" && (
          <div className="felt-card p-8 text-center">
            <img
              src="/images/sajagu-felt.jpg"
              alt="사자구"
              className="mx-auto h-16 w-16 rounded-2xl border-2 border-dashed border-[#d99d62]"
            />
            <h2 className="font-display mt-3 text-lg text-[#3a291e]">
              Supabase 연결 키를 입력해 주세요
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#7b6654] sm:text-sm">
              <code className="rounded bg-[#f4ece0] px-1.5 py-0.5 font-mono text-[#a64b17]">
                .env.local
              </code>{" "}
              파일에 Supabase URL과 키를 입력하면 실시간 특가가 표시됩니다.
            </p>
          </div>
        )}

        {/* Error State */}
        {loadState.status === "error" && (
          <div className="felt-card p-8 text-center">
            <AlertCircle className="mx-auto h-9 w-9 text-[#d34942]" />
            <h2 className="font-display mt-3 text-lg text-[#3a291e]">
              특가 데이터를 불러오지 못했어요
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-[#c83d37] sm:text-sm">
              {loadState.message}
            </p>
            <button
              type="button"
              onClick={() => void loadProducts(true)}
              className="felt-btn-primary mt-4 cursor-pointer rounded-xl px-5 py-2 text-xs font-bold"
            >
              다시 시도
            </button>
          </div>
        )}

        {/* Ready State */}
        {loadState.status === "ready" &&
          (filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onOpenChart={(item) => setActiveProduct(item)}
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="felt-card flex flex-col items-center justify-center px-6 py-16 text-center">
              <img
                src="/images/sajagu-felt.jpg"
                alt="사자구"
                className="h-20 w-20 rounded-2xl border-2 border-dashed border-[#d99d62]"
              />
              <p className="font-display mt-3 text-base text-[#3a291e]">
                사자구가 특가 상품을 찾고 있어요!
              </p>
              <p className="mt-1 text-xs text-[#7b6654]">
                잠시 후 새로고침하시면 최신 특가가 올라옵니다.
              </p>
              <button
                type="button"
                onClick={() => void loadProducts(true)}
                className="felt-btn-secondary mt-4 cursor-pointer rounded-xl px-4 py-2 text-xs font-bold"
              >
                목록 새로고침
              </button>
            </div>
          ) : (
            <div className="felt-card flex flex-col items-center justify-center px-6 py-16 text-center">
              <img
                src="/images/sajagu-felt.jpg"
                alt="사자구"
                className="h-20 w-20 rounded-2xl border-2 border-dashed border-[#d99d62] opacity-90"
              />
              <p className="font-display mt-3 text-base text-[#3a291e]">
                조건에 맞는 상품이 아직 없어요!
              </p>
              <p className="mt-1 text-xs text-[#7b6654]">
                다른 키워드나 플랫폼·카테고리를 선택해 구경해 보세요.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("전체");
                  setSelectedPlatform("전체");
                }}
                className="felt-btn-primary mt-4 cursor-pointer rounded-xl px-5 py-2 text-xs font-bold"
              >
                전체 상품 보기
              </button>
            </div>
          ))}
      </main>

      {/* Cozy Felt Footer */}
      <footer className="mx-auto mt-12 max-w-5xl px-4 text-center sm:px-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-dashed border-[#d8c6ae] bg-[#fbf7ef] px-4 py-2 text-xs font-semibold text-[#7b6654]">
          <img
            src="/images/sajagu-felt.jpg"
            alt="사자구"
            className="h-5 w-5 rounded-full object-cover"
          />
          <span>사자구 실시간 특가 · 매일 30분마다 자동 업데이트</span>
        </div>
      </footer>

      {/* Price History Modal */}
      <PriceChartModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
      />

      {/* 급락 알림방 안내 모달 (추후 오픈채팅/텔레그램 링크 연결 자리) */}
      {alertModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2a1c12]/60 p-4 backdrop-blur-[2px]"
          onClick={() => setAlertModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="alert-room-modal-title"
        >
          <div
            className="felt-modal w-full max-w-sm overflow-hidden rounded-[28px] p-6 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative z-10">
              <img
                src="/images/sajagu-felt.jpg"
                alt="사자구"
                className="mx-auto h-16 w-16 rounded-2xl border-2 border-dashed border-[#d99d62]"
              />
              <h3
                id="alert-room-modal-title"
                className="font-display mt-3 text-lg text-[#3a291e]"
              >
                🔔 사자구 급락 알림방
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#7b6654] sm:text-sm">
                카카오톡 오픈채팅·텔레그램 실시간 알림방이 곧 오픈됩니다!
                <br />
                지금은 <strong className="text-[#3a291e]">사자구 스레드(@sajagu99)</strong>에서
                15% 이상 급락 특가를 가장 먼저 받아보실 수 있어요.
              </p>

              <div className="mt-5 flex flex-col gap-2">
                <a
                  href={THREADS_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="felt-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold sm:text-sm"
                >
                  사자구 스레드(@sajagu99) 팔로우하기
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setAlertModalOpen(false)}
                  className="felt-btn-secondary cursor-pointer rounded-xl py-2.5 text-xs font-bold sm:text-sm"
                >
                  닫기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
