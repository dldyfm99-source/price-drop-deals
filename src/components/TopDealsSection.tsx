"use client";

import { ArrowRight, Flame, LineChart, Sparkles, TrendingDown } from "lucide-react";
import { Product, formatWon, getProductPricing } from "@/data/products";

interface TopDealsSectionProps {
  products: Product[];
  onOpenChart: (product: Product) => void;
}

const RANK_BADGE_STYLES = [
  {
    label: "TOP 1",
    className: "felt-patch-berry text-white",
  },
  {
    label: "TOP 2",
    className: "felt-patch-honey text-white",
  },
  {
    label: "TOP 3",
    className: "felt-patch-cocoa text-[#ffe6b8]",
  },
];

export default function TopDealsSection({
  products,
  onOpenChart,
}: TopDealsSectionProps) {
  if (products.length === 0) return null;

  return (
    <section aria-label="오늘의 급락 TOP 3" className="mb-6">
      {/* Section Header */}
      <div className="mb-3 flex items-end justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#fdeae8] text-[#d34942]">
              <Flame className="h-4 w-4" />
            </span>
            <h2 className="font-display text-lg text-[#3a291e] sm:text-xl">
              지금 가장 많이 빠진 TOP 3
            </h2>
          </div>
          <p className="mt-0.5 text-[11px] font-medium text-[#7b6654] sm:text-xs">
            하린하린픽이 실시간으로 뽑은 오늘의 최고 혜택 상품 3가지
          </p>
        </div>
        <span className="text-[11px] font-bold text-[#9c846f] sm:hidden">
          옆으로 밀어보기 →
        </span>
      </div>

      {/* Horizontal Swipe on Mobile, 3-Column Row on Desktop */}
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
        {products.slice(0, 3).map((product, index) => {
          const pricing = getProductPricing(product);
          const rank = RANK_BADGE_STYLES[index] ?? RANK_BADGE_STYLES[2];
          const isCoupang = product.platform === "쿠팡";

          const ctaLabel =
            pricing.savingsAmount > 0
              ? `지금 -${formatWon(pricing.savingsAmount)} 할인가 보기`
              : `${product.platform} 최저가 확인`;

          return (
            <article
              key={product.id}
              className="felt-card flex w-[82vw] max-w-[310px] shrink-0 snap-start flex-col justify-between overflow-hidden sm:w-auto sm:max-w-none"
            >
              <div className="relative z-10 flex flex-col gap-3 p-4">
                {/* Top Row: Rank Patch + Discount / 30d Emphasis */}
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    className={`font-display inline-flex items-center rounded-xl px-2.5 py-0.5 text-xs ${rank.className}`}
                  >
                    {rank.label}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {pricing.drop30dRate > 0 ? (
                      <span className="inline-flex items-center gap-0.5 rounded-lg border border-dashed border-[#eab5b2] bg-[#fdf0ef] px-2 py-0.5 text-[11px] font-extrabold text-[#c83d37]">
                        <TrendingDown className="h-3 w-3" />
                        30일 평균 대비 -{pricing.drop30dRate}%
                      </span>
                    ) : pricing.discountRate > 0 ? (
                      <span className="felt-patch-berry font-display inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 text-xs text-white">
                        -{pricing.discountRate}%
                      </span>
                    ) : (
                      <span className="felt-patch-honey font-display inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 text-[11px] text-white">
                        <Sparkles className="h-3 w-3" />
                        {product.badgeNote === "골드박스" ? "골드박스" : "인기 특가"}
                      </span>
                    )}
                  </div>
                </div>

                {/* Product Body: Thumbnail + Info */}
                <div className="flex gap-3">
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-2 border-[#efe5d5] bg-white p-1">
                    <img
                      src={product.thumbnail}
                      alt={product.name}
                      loading="eager"
                      className="h-full w-full rounded-xl object-contain"
                    />
                    {pricing.discountRate > 0 && (
                      <span className="felt-patch-berry font-display absolute top-1 left-1 rounded-lg px-1.5 py-0.5 text-[11px] leading-none text-white">
                        -{pricing.discountRate}%
                      </span>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="mb-1 flex items-center gap-1">
                        <span
                          className={`inline-flex items-center rounded-md border border-dashed px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                            isCoupang
                              ? "border-[#e7b2af] bg-[#fbe9e8] text-[#c33c36]"
                              : "border-[#b5cde9] bg-[#e9f2fc] text-[#2860b5]"
                          }`}
                        >
                          {product.platform}
                        </span>
                        <span className="rounded-md bg-[#f6efe3] px-1.5 py-0.5 text-[10px] font-semibold text-[#755e4b]">
                          {product.category}
                        </span>
                      </div>
                      <h3 className="line-clamp-2 text-[13px] font-bold leading-snug text-[#3a291e]">
                        {product.name}
                      </h3>
                    </div>

                    <div className="mt-1.5">
                      {pricing.savingsAmount > 0 ? (
                        <div className="flex items-center gap-1 text-[11px] text-[#9b8572]">
                          <span>{pricing.referenceLabel}</span>
                          <span className="line-through">
                            {formatWon(pricing.referencePrice)}
                          </span>
                        </div>
                      ) : (
                        <p className="text-[10px] font-medium text-[#9b8572]">
                          실시간 최저가 추적 중
                        </p>
                      )}
                      <div className="flex flex-wrap items-baseline gap-1.5">
                        <span className="text-base font-extrabold tracking-tight text-[#2e1f16]">
                          {formatWon(product.currentPrice)}
                        </span>
                        {pricing.savingsAmount > 0 && (
                          <span className="rounded bg-[#fdeae8] px-1 py-0.5 text-[11px] font-extrabold text-[#c83d37]">
                            -{formatWon(pricing.savingsAmount)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="relative z-10 flex items-center gap-2 border-t border-dashed border-[#e5d8c4] bg-[#faf4e9]/90 px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => onOpenChart(product)}
                  aria-label="가격 그래프 보기"
                  className="felt-btn-secondary inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl px-2.5 py-2 text-xs font-bold"
                >
                  <LineChart className="h-4 w-4 text-[#8c6b4f]" />
                </button>
                <a
                  href={product.affiliateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="felt-btn-primary inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-bold"
                >
                  <span className="truncate">{ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
