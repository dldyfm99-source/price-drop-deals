"use client";

import { ArrowRight, LineChart, Sparkles, TrendingDown } from "lucide-react";
import { Product, formatWon, getProductPricing } from "@/data/products";

interface ProductCardProps {
  product: Product;
  onOpenChart: (product: Product) => void;
}

export default function ProductCard({ product, onOpenChart }: ProductCardProps) {
  const isCoupang = product.platform === "쿠팡";
  const pricing = getProductPricing(product);
  const hasDiscount = pricing.discountRate > 0;
  const isAllTimeLow =
    hasDiscount && product.currentPrice <= product.lowestPriceAllTime;

  const ctaLabel =
    pricing.savingsAmount > 0
      ? `지금 -${formatWon(pricing.savingsAmount)} 할인가 보기`
      : `${product.platform} 최저가 확인`;

  return (
    <article className="felt-card group flex flex-col justify-between overflow-hidden">
      {/* Main Content: Horizontal on mobile, vertical on sm+ */}
      <div className="relative z-10 flex flex-row gap-3.5 p-4 sm:flex-col sm:gap-3 sm:p-4.5">
        {/* Thumbnail */}
        <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border-2 border-[#efe5d5] bg-white p-1.5 sm:aspect-square sm:h-auto sm:w-full">
          <img
            src={product.thumbnail}
            alt={product.name}
            loading="lazy"
            className="h-full w-full rounded-xl object-contain transition-transform duration-300 group-hover:scale-[1.04]"
          />

          {/* Top-Left Hand-stitched Felt Patch Badge */}
          {hasDiscount ? (
            <span className="felt-patch-berry font-display absolute top-2 left-2 inline-flex items-center gap-0.5 rounded-xl px-2.5 py-0.5 text-xs tracking-tight text-white sm:px-3 sm:py-1 sm:text-sm">
              <TrendingDown className="h-3.5 w-3.5" />
              -{pricing.discountRate}%
            </span>
          ) : (
            <span className="felt-patch-honey font-display absolute top-2 left-2 inline-flex items-center gap-1 rounded-xl px-2.5 py-0.5 text-[11px] text-white sm:px-2.5 sm:py-1 sm:text-xs">
              <Sparkles className="h-3 w-3" />
              {product.badgeNote === "골드박스" ? "골드박스" : "하린하린픽"}
            </span>
          )}

          {/* All-time low stitched pill on desktop */}
          {isAllTimeLow && (
            <span className="felt-patch-cocoa font-display absolute bottom-2 left-2 hidden rounded-lg px-2 py-0.5 text-[11px] text-[#ffe1a8] sm:inline-flex">
              역대 최저가
            </span>
          )}
        </div>

        {/* Info */}
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            {/* Felt Patch Tags Row */}
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-lg border border-dashed px-2 py-0.5 text-[11px] font-bold leading-none ${
                  isCoupang
                    ? "border-[#e7b2af] bg-[#fbe9e8] text-[#c33c36]"
                    : "border-[#b5cde9] bg-[#e9f2fc] text-[#2860b5]"
                }`}
              >
                {product.platform}
              </span>
              <span className="inline-flex items-center rounded-lg border border-dashed border-[#dfd2be] bg-[#f6efe3] px-2 py-0.5 text-[11px] font-semibold leading-none text-[#755e4b]">
                {product.category}
              </span>
              {product.badgeNote && product.badgeNote !== "골드박스" && (
                <span
                  className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-semibold leading-none ${
                    product.badgeNote === "역대 최저가"
                      ? "bg-[#fef2d8] text-[#b46514]"
                      : "bg-[#e9f4eb] text-[#2f7a49]"
                  }`}
                >
                  {product.badgeNote}
                </span>
              )}
              <span className="ml-auto text-[11px] font-medium text-[#9c8672]">
                {product.updatedLabel}
              </span>
            </div>

            {/* Product Name */}
            <h2 className="line-clamp-2 text-[14px] font-bold leading-snug text-[#3a291e] sm:min-h-[2.6rem] sm:text-[15px]">
              {product.name}
            </h2>
          </div>

          {/* Pricing Section */}
          <div className="mt-2.5 sm:mt-3">
            {/* Emphasized 30-day average drop badge when 30d data exists */}
            {pricing.drop30dRate > 0 && (
              <div className="mb-1">
                <span className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[#eab5b2] bg-[#fdf0ef] px-2 py-0.5 text-[11px] font-extrabold text-[#c83d37]">
                  <TrendingDown className="h-3 w-3" />
                  30일 평균 대비 -{pricing.drop30dRate}%
                </span>
              </div>
            )}

            {pricing.savingsAmount > 0 ? (
              <div className="flex items-center gap-1.5 text-xs text-[#9b8572]">
                <span>{pricing.referenceLabel}</span>
                <span className="line-through decoration-[#b7a28e]">
                  {formatWon(pricing.referencePrice)}
                </span>
              </div>
            ) : (
              <div className="text-[11px] font-medium text-[#9b8572]">
                하린하린픽이 30일 가격 추이 기록 중
              </div>
            )}

            <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5">
              <span className="text-lg font-extrabold tracking-tight text-[#2e1f16] sm:text-xl">
                {formatWon(product.currentPrice)}
              </span>
              {pricing.savingsAmount > 0 && (
                <span className="rounded-md bg-[#fdeae8] px-1.5 py-0.5 text-xs font-extrabold text-[#c83d37]">
                  -{formatWon(pricing.savingsAmount)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="relative z-10 flex items-center gap-2 border-t border-dashed border-[#e5d8c4] bg-[#faf4e9]/85 px-4 py-3">
        <button
          type="button"
          onClick={() => onOpenChart(product)}
          className="felt-btn-secondary inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl px-2.5 py-2.5 text-xs font-bold sm:px-3 sm:text-[13px]"
        >
          <LineChart className="h-4 w-4 text-[#8c6b4f]" />
          <span>그래프</span>
        </button>

        <a
          href={product.affiliateUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="felt-btn-primary inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-3 py-2.5 text-xs font-bold sm:text-[13px]"
        >
          <span className="truncate">{ctaLabel}</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
        </a>
      </div>
    </article>
  );
}
