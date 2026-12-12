"use client";

import { useEffect } from "react";
import { ExternalLink, TrendingDown, X } from "lucide-react";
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
import { PricePoint, Product, formatWon } from "@/data/products";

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
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur-xs">
      <p className="font-semibold text-slate-500">{label}</p>
      <p className="mt-0.5 text-sm font-extrabold text-slate-950">
        {formatWon(price)}
      </p>
      <p
        className={`mt-0.5 text-[11px] font-semibold ${
          diff <= 0 ? "text-rose-600" : "text-slate-500"
        }`}
      >
        30일 평균 대비 {diff <= 0 ? `-${formatWon(Math.abs(diff))}` : `+${formatWon(diff)}`}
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

  const prices = product.priceHistory.map((p) => p.price);
  const minVal = Math.min(...prices, product.lowestPriceAllTime);
  const maxVal = Math.max(...prices, product.avgPrice30d);
  const padding = Math.max(Math.round((maxVal - minVal) * 0.2), 500);
  const yMin = Math.max(0, Math.floor((minVal - padding) / 500) * 500);
  const yMax = Math.ceil((maxVal + padding) / 500) * 500;

  const isCoupang = product.platform === "쿠팡";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="price-chart-modal-title"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 pt-3 pb-4 sm:pt-5">
          <div className="min-w-0">
            <div className="mb-1.5 flex items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold leading-none ${
                  isCoupang
                    ? "border-rose-200 bg-rose-50 text-rose-600"
                    : "border-blue-200 bg-blue-50 text-[#0064FF]"
                }`}
              >
                {product.platform}
              </span>
              {product.discountRate > 0 ? (
                <span className="inline-flex items-center gap-0.5 rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-extrabold leading-none text-white">
                  <TrendingDown className="h-3 w-3" />-{product.discountRate}%
                </span>
              ) : (
                <span className="inline-flex items-center rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-bold leading-none text-white">
                  실시간 추적중
                </span>
              )}
            </div>
            <h3
              id="price-chart-modal-title"
              className="line-clamp-2 text-base font-bold leading-snug text-slate-900"
            >
              {product.name}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="모달 닫기"
            className="shrink-0 cursor-pointer rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4">
          {/* 3-Column Summary Cards: 역대 최저가 / 30일 평균가 / 현재가 */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-blue-100 bg-blue-50/70 px-3 py-2.5 text-center">
              <p className="text-[11px] font-semibold text-blue-600">
                역대 최저가
              </p>
              <p className="mt-1 text-sm font-extrabold tracking-tight text-blue-950 sm:text-base">
                {formatWon(product.lowestPriceAllTime)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50 px-3 py-2.5 text-center">
              <p className="text-[11px] font-semibold text-slate-500">
                30일 평균가
              </p>
              <p className="mt-1 text-sm font-extrabold tracking-tight text-slate-700 sm:text-base">
                {formatWon(product.avgPrice30d)}
              </p>
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/80 px-3 py-2.5 text-center">
              <p className="text-[11px] font-semibold text-rose-600">현재가</p>
              <p className="mt-1 text-sm font-extrabold tracking-tight text-rose-600 sm:text-base">
                {formatWon(product.currentPrice)}
              </p>
            </div>
          </div>

          {/* Chart Container */}
          <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/60 p-3">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-xs font-bold text-slate-700">
                최근 30일 가격 변동 추이
              </span>
              <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <span className="inline-block h-0.5 w-3.5 border-t-2 border-dashed border-slate-400" />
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
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={{ stroke: "#cbd5e1" }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    domain={[yMin, yMax]}
                    tickFormatter={formatYAxis}
                    tick={{ fontSize: 11, fill: "#64748b" }}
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
                    stroke="#94a3b8"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                  />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke="#e11d48"
                    strokeWidth={2.75}
                    dot={{
                      r: 3,
                      fill: "#ffffff",
                      stroke: "#e11d48",
                      strokeWidth: 2,
                    }}
                    activeDot={{
                      r: 5.5,
                      fill: "#e11d48",
                      stroke: "#ffffff",
                      strokeWidth: 2,
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="flex gap-2.5 border-t border-slate-100 bg-slate-50/80 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="w-24 shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-600 transition-colors hover:bg-slate-100"
          >
            닫기
          </button>
          <a
            href={product.affiliateUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-rose-700"
          >
            {product.platform}에서 최저가 보기
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
