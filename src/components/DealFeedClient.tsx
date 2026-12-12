"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownWideNarrow,
  Database,
  Flame,
  RefreshCw,
  Search,
  TrendingDown,
  X,
} from "lucide-react";
import {
  CATEGORIES,
  Category,
  Product,
  SORT_OPTIONS,
  SortOption,
} from "@/data/products";
import { fetchProductsFromSupabase } from "@/lib/deals";
import ProductCard from "./ProductCard";
import PriceChartModal from "./PriceChartModal";

type LoadState =
  | { status: "loading" }
  | { status: "not_configured" }
  | { status: "error"; message: string }
  | { status: "ready" };

export default function DealFeedClient() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category>("전체");
  const [sortBy, setSortBy] = useState<SortOption>("discount");
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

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

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = products.filter((product) => {
      const matchesCategory =
        selectedCategory === "전체" || product.category === selectedCategory;
      const matchesQuery =
        query.length === 0 ||
        product.name.toLowerCase().includes(query) ||
        product.platform.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query);

      return matchesCategory && matchesQuery;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "discount") {
        return b.discountRate - a.discountRate;
      }
      if (sortBy === "latest") {
        return (
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      }
      return a.currentPrice - b.currentPrice;
    });
  }, [products, searchQuery, selectedCategory, sortBy]);

  return (
    <div className="min-h-screen bg-[#f5f6f8] pb-16">
      {/* 1. 최상단 고정 바 (sticky top-0) */}
      <div className="sticky top-0 z-50 w-full border-b border-slate-800 bg-slate-900/95 px-3 py-2 text-center text-[11px] leading-snug text-slate-100 backdrop-blur-sm sm:text-xs">
        <p className="mx-auto max-w-5xl">
          [광고] 쿠팡 파트너스 및 토스쇼핑 쉐어링크 활동의 일환으로, 링크 구매 시 일정액의 수수료를 제공받습니다.
        </p>
      </div>

      {/* 2. 상단 헤더 */}
      <header className="border-b border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="mx-auto max-w-5xl px-4 pt-4 pb-3 sm:px-6 sm:pt-5">
          {/* Title Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-600 text-white shadow-xs">
                <TrendingDown className="h-4 w-4 stroke-[2.5]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-extrabold tracking-tight text-slate-950 sm:text-xl">
                    실시간 가격 급락 특가
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-600 ring-1 ring-rose-200/80">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500" />
                    LIVE
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 sm:text-xs">
                  최근 30일 평균가 대비 급락한 쿠팡·토스 핫딜 모아보기
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void loadProducts(true)}
              disabled={isRefreshing || loadState.status === "loading"}
              aria-label="특가 목록 새로고침"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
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

          {/* Search Input */}
          <div className="relative mt-3.5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="상품명 검색 (예: 삼다수, 에어팟, 비비고, 다우니)"
              aria-label="상품명 검색"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-rose-400 focus:bg-white focus:ring-2 focus:ring-rose-100 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="검색어 지우기"
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Horizontal Scrollable Category Tabs */}
          <nav
            aria-label="카테고리 선택"
            className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
          >
            {CATEGORIES.map((category) => {
              const isSelected = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-all sm:text-[13px] ${
                    isSelected
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Feed */}
      <main className="mx-auto max-w-5xl px-4 pt-4 sm:px-6 sm:pt-5">
        {/* Toolbar: Count + Sort */}
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 sm:text-sm">
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-rose-500" />총{" "}
              <strong className="font-extrabold text-slate-950">
                {filteredProducts.length}
              </strong>
              개 급락 특가
            </span>
            {loadState.status === "ready" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                <Database className="h-3 w-3" />
                Supabase 연동됨
              </span>
            )}
          </div>

          {/* Sort Options */}
          <div
            role="group"
            aria-label="정렬 기준"
            className="flex items-center gap-1 rounded-xl border border-slate-200/90 bg-white p-1"
          >
            <ArrowDownWideNarrow className="ml-1.5 hidden h-3.5 w-3.5 text-slate-400 sm:block" />
            {SORT_OPTIONS.map((option) => {
              const active = sortBy === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setSortBy(option.value)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors sm:text-xs ${
                    active
                      ? "bg-rose-50 text-rose-600"
                      : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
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
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="flex gap-3.5 sm:flex-col">
                  <div className="h-28 w-28 shrink-0 animate-pulse rounded-xl bg-slate-200 sm:aspect-square sm:h-auto sm:w-full" />
                  <div className="flex-1 space-y-2.5 py-1">
                    <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
                    <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
                    <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                    <div className="mt-3 h-6 w-28 animate-pulse rounded bg-slate-200" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Not Configured State */}
        {loadState.status === "not_configured" && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-center">
            <Database className="mx-auto h-9 w-9 text-amber-600" />
            <h2 className="mt-3 text-base font-extrabold text-slate-900">
              Supabase 연결 키를 입력해 주세요
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
              프로젝트 루트의 <code className="rounded bg-white px-1.5 py-0.5 font-mono text-amber-900">.env.local</code> 파일에{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-amber-900">NEXT_PUBLIC_SUPABASE_URL</code>과{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-amber-900">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>를
              입력한 뒤 개발 서버를 재시작하면 실제 DB 데이터가 표시됩니다.
            </p>
          </div>
        )}

        {/* Error State */}
        {loadState.status === "error" && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center">
            <AlertCircle className="mx-auto h-9 w-9 text-rose-600" />
            <h2 className="mt-3 text-base font-extrabold text-slate-900">
              Supabase 데이터를 불러오지 못했습니다
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-rose-700 sm:text-sm">
              {loadState.message}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              SQL Editor에서 테이블·RLS 쿼리를 실행했는지와 `.env.local` 키를 확인해 주세요.
            </p>
            <button
              type="button"
              onClick={() => void loadProducts(true)}
              className="mt-4 cursor-pointer rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              다시 시도
            </button>
          </div>
        )}

        {/* Ready State */}
        {loadState.status === "ready" &&
          (filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onOpenChart={(item) => setActiveProduct(item)}
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <Database className="h-8 w-8 text-emerald-500" />
              <p className="mt-3 text-sm font-bold text-slate-800">
                Supabase DB에 정상 연결되었습니다!
              </p>
              <p className="mt-1 text-xs text-slate-500">
                아직 <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">products</code> 테이블에 등록된 상품이 없습니다. 테스트 상품을 추가하면 바로 표시됩니다.
              </p>
              <button
                type="button"
                onClick={() => void loadProducts(true)}
                className="mt-4 cursor-pointer rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                목록 새로고침
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <Search className="h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm font-bold text-slate-700">
                검색 조건에 맞는 특가 상품이 없습니다.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                다른 검색어나 카테고리를 선택해 보세요.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("전체");
                }}
                className="mt-4 cursor-pointer rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                전체 상품 보기
              </button>
            </div>
          ))}
      </main>

      {/* Price History Modal */}
      <PriceChartModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
      />
    </div>
  );
}
