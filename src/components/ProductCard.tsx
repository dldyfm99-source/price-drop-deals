"use client";

import { ExternalLink, LineChart, TrendingDown } from "lucide-react";
import { Product, formatWon } from "@/data/products";

interface ProductCardProps {
  product: Product;
  onOpenChart: (product: Product) => void;
}

export default function ProductCard({ product, onOpenChart }: ProductCardProps) {
  const isCoupang = product.platform === "쿠팡";
  const savings = product.avgPrice30d - product.currentPrice;
  const hasDiscount = product.discountRate > 0;
  const isAllTimeLow =
    hasDiscount && product.currentPrice <= product.lowestPriceAllTime;

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all duration-200 hover:border-slate-300 hover:shadow-md">
      {/* Main Content: Horizontal on mobile, vertical on sm+ */}
      <div className="flex flex-row gap-3.5 p-3.5 sm:flex-col sm:gap-3 sm:p-4">
        {/* Thumbnail */}
        <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-white sm:aspect-square sm:h-auto sm:w-full">
          <img
            src={product.thumbnail}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {/* Discount Rate Badge (or Goldbox / Live Tracking Badge) */}
          {hasDiscount ? (
            <span className="absolute top-2 left-2 inline-flex items-center gap-0.5 rounded-lg bg-rose-600 px-2 py-0.5 text-xs font-extrabold tracking-tight text-white shadow-sm sm:px-2.5 sm:py-1 sm:text-sm">
              <TrendingDown className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              -{product.discountRate}%
            </span>
          ) : (
            <span className="absolute top-2 left-2 inline-flex items-center rounded-lg bg-slate-900/85 px-2 py-0.5 text-[11px] font-bold tracking-tight text-white shadow-sm backdrop-blur-xs sm:px-2.5 sm:py-1 sm:text-xs">
              {product.badgeNote === "골드박스" ? "골드박스" : "실시간 특가"}
            </span>
          )}

          {/* All-time low pill on desktop thumbnail */}
          {isAllTimeLow && (
            <span className="absolute bottom-2 left-2 hidden rounded-md bg-slate-900/85 px-2 py-0.5 text-[11px] font-bold text-amber-300 backdrop-blur-xs sm:inline-flex">
              역대 최저가
            </span>
          )}
        </div>

        {/* Info */}
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            {/* Badges Row */}
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold leading-none ${
                  isCoupang
                    ? "border-rose-200 bg-rose-50 text-rose-600"
                    : "border-blue-200 bg-blue-50 text-[#0064FF]"
                }`}
              >
                {product.platform}
              </span>
              <span className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium leading-none text-slate-600">
                {product.category}
              </span>
              {product.badgeNote && (
                <span
                  className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold leading-none ${
                    product.badgeNote === "역대 최저가"
                      ? "bg-amber-50 text-amber-700"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {product.badgeNote}
                </span>
              )}
              <span className="ml-auto text-[11px] text-slate-400">
                {product.updatedLabel}
              </span>
            </div>

            {/* Product Name */}
            <h2 className="line-clamp-2 text-[14px] font-semibold leading-snug text-slate-900 sm:min-h-[2.6rem] sm:text-[15px]">
              {product.name}
            </h2>
          </div>

          {/* Pricing Section */}
          <div className="mt-2.5 sm:mt-3">
            {savings > 0 ? (
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <span>30일 평균</span>
                <span className="line-through decoration-slate-400">
                  {formatWon(product.avgPrice30d)}
                </span>
              </div>
            ) : (
              <div className="text-[11px] font-medium text-slate-400">
                30일 가격 추이 수집 중
              </div>
            )}
            <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
              <span className="text-lg font-extrabold tracking-tight text-slate-950 sm:text-xl">
                {formatWon(product.currentPrice)}
              </span>
              {savings > 0 && (
                <span className="text-xs font-bold text-rose-600">
                  -{formatWon(savings)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2 border-t border-slate-100 bg-slate-50/70 px-3.5 py-2.5 sm:px-4 sm:py-3">
        <button
          type="button"
          onClick={() => onOpenChart(product)}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 active:scale-[0.99] sm:text-[13px]"
        >
          <LineChart className="h-4 w-4 text-slate-500" />
          가격 그래프
        </button>

        <a
          href={product.affiliateUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-rose-700 active:scale-[0.99] sm:text-[13px]"
        >
          최저가 보기
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </article>
  );
}
