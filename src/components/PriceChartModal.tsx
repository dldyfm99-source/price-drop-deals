"use client";

import { useEffect } from "react";
import { ArrowRight, Sparkles, TrendingDown, X } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  PricePoint,
  Product,
  formatWon,
  getProductPricing,
} from "@/data/products";

interface PriceChartModalProps {
  product: Product | null;
  onClose: () => void;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value?: number; payload?: PricePoint }>;
  label?: string;
  avgPrice30d: number;
}

function CustomTooltip({
  active,
  payload,
  label,
  avgPrice30d,
}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const price = Number(payload[0]?.value ?? 0);
  const diff = price - avgPrice30d;

  return (
    <div className="rounded-2xl border-2 border-dashed border-[#d8c4a8] bg-[#fffdf8]/95 px-3 py-2 text-xs shadow-lg backdrop-blur-xs">
      <p className="font-bold text-[#8c735d]">{label}</p>
      <p className="mt-0.5 text-sm font-extrabold text-[#2e1f16]">
        {formatWon(price)}
      </p>
      <p
        className={`mt-0.5 text-[11px] font-bold ${
          diff <= 0 ? "text-[#d34942]" : "text-[#7b6654]"
        }`}
      >
        30일 평균 대비{" "}
        {diff <= 0 ? `-${formatWon(Math.abs(diff))}` : `+${formatWon(diff)}`}
      </p>
    </div>
  );
}

function formatYAxis(value: number): string {
  if (value >= 10000) {
    const man = value / 10000;
    return Number.isInteger(man) ? `${man}만` : `${man.toFixed(1)}만`;
  }
  return `${(value / 1000).toFixed(0)}천`;
}

export default function PriceChartModal({
  product,
  onClose,
}: PriceChartModalProps) {
  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [product, onClose]);

  if (!product) return null;

  const pricing = getProductPricing(product);
  const prices = product.priceHistory.map((p) => p.price);
  const minVal = Math.min(...prices, product.lowestPriceAllTime);
  const maxVal = Math.max(...prices, product.avgPrice30d);
  const padding = Math.max(Math.round((maxVal - minVal) * 0.2), 500);
  const yMin = Math.max(0, Math.floor((minVal - padding) / 500) * 500);
  const yMax = Math.ceil((maxVal + padding) / 500) * 500;

  const isCoupang = product.platform === "쿠팡";
  const ctaLabel =
    pricing.savingsAmount > 0
      ? `지금 -${formatWon(pricing.savingsAmount)} 할인가 보기`
      : `${product.platform} 최저가 확인`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#2a1c12]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="price-chart-modal-title"
    >
      <div
        className="felt-modal w-full max-w-lg overflow-hidden rounded-t-[28px] sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="relative z-10 flex justify-center pt-3 pb-1 sm:hidden">
          <div className="h-1.5 w-11 rounded-full bg-[#d8c6ae]" />
        </div>

        {/* Header */}
        <div className="relative z-10 flex items-start justify-between gap-3 border-b-2 border-dashed border-[#e8dbc7] px-6 pt-3 pb-4 sm:pt-5">
          <div className="min-w-0">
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
              {pricing.drop30dRate > 0 ? (
                <span className="felt-patch-berry font-display inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 text-[11px] leading-none text-white">
                  <TrendingDown className="h-3 w-3" />
                  30일 평균 대비 -{pricing.drop30dRate}%
                </span>
              ) : pricing.discountRate > 0 ? (
                <span className="felt-patch-berry font-display inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 text-[11px] leading-none text-white">
                  <TrendingDown className="h-3 w-3" />정가 대비 -{pricing.discountRate}%
                </span>
              ) : (
                <span className="felt-patch-honey font-display inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 text-[11px] leading-none text-white">
                  <Sparkles className="h-3 w-3" />
                  가격 추적중
                </span>
              )}
            </div>
            <h3
              id="price-chart-modal-title"
              className="line-clamp-2 text-base font-bold leading-snug text-[#3a291e]"
            >
              {product.name}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="모달 닫기"
            className="shrink-0 cursor-pointer rounded-full border border-dashed border-[#d8c6ae] bg-[#f7f0e4] p-1.5 text-[#7b6654] transition-colors hover:bg-[#eee2cf] hover:text-[#3a291e]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="relative z-10 px-6 py-4">
          {/* 3-Column Felt Stat Patches: 역대 최저가 / 30일 평균가 / 현재가 */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border-2 border-dashed border-[#bcd2ec] bg-[#eef5fd] px-3 py-2.5 text-center">
              <p className="text-[11px] font-bold text-[#2b62b8]">역대 최저가</p>
              <p className="mt-1 text-sm font-extrabold tracking-tight text-[#1e3f73] sm:text-base">
                {formatWon(product.lowestPriceAllTime)}
              </p>
            </div>

            <div className="rounded-2xl border-2 border-dashed border-[#dcd0bc] bg-[#f7f1e6] px-3 py-2.5 text-center">
              <p className="text-[11px] font-bold text-[#7d6754]">30일 평균가</p>
              <p className="mt-1 text-sm font-extrabold tracking-tight text-[#4a3525] sm:text-base">
                {formatWon(product.avgPrice30d)}
              </p>
            </div>

            <div className="rounded-2xl border-2 border-dashed border-[#eab4b1] bg-[#fdf0ef] px-3 py-2.5 text-center">
              <p className="text-[11px] font-bold text-[#c83d37]">현재가</p>
              <p className="mt-1 text-sm font-extrabold tracking-tight text-[#c83d37] sm:text-base">
                {formatWon(product.currentPrice)}
              </p>
            </div>
          </div>

          {/* Chart Container */}
          <div className="mt-4 rounded-2xl border-2 border-dashed border-[#e5d8c4] bg-[#faf4e9]/85 p-3.5">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="font-display text-sm text-[#4a3525]">
                최근 30일 가격 변동 추이
              </span>
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#87705c]">
                <span className="inline-block h-0.5 w-3.5 border-t-2 border-dashed border-[#a68f78]" />
                30일 평균가
              </span>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={product.priceHistory}
                  margin={{ top: 10, right: 12, left: -10, bottom: 2 }}
                >
                  <CartesianGrid
                    strokeDasharray="4 4"
                    vertical={false}
                    stroke="#e5d7c3"
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "#7b6654" }}
                    tickLine={false}
                    axisLine={{ stroke: "#d6c5ad" }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    domain={[yMin, yMax]}
                    tickFormatter={formatYAxis}
                    tick={{ fontSize: 11, fill: "#7b6654" }}
                    tickLine={false}
                    axisLine={false}
                    width={52}
                  />
                  <Tooltip
                    content={
                      <CustomTooltip avgPrice30d={product.avgPrice30d} />
                    }
                  />
                  <ReferenceLine
                    y={product.avgPrice30d}
                    stroke="#a68f78"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                  />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke="#d34942"
                    strokeWidth={3}
                    dot={{
                      r: 3.5,
                      fill: "#fffdf8",
                      stroke: "#d34942",
                      strokeWidth: 2,
                    }}
                    activeDot={{
                      r: 6,
                      fill: "#d34942",
                      stroke: "#fffdf8",
                      strokeWidth: 2,
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="relative z-10 flex gap-2.5 border-t-2 border-dashed border-[#e8dbc7] bg-[#faf4e9] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="felt-btn-secondary w-24 shrink-0 cursor-pointer rounded-xl py-3 text-sm font-bold"
          >
            닫기
          </button>
          <a
            href={product.affiliateUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="felt-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-3 text-sm font-bold"
          >
            <span className="truncate">{ctaLabel}</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </a>
        </div>
      </div>
    </div>
  );
}
