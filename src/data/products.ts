export type Platform = "쿠팡" | "토스";

export type PlatformFilter = "전체" | Platform;

export type Category =
  | "전체"
  | "생필품"
  | "가전/디지털"
  | "식품"
  | "생활용품";

export type SortOption = "discount" | "latest" | "price_asc";

export interface PricePoint {
  date: string;
  price: number;
}

export interface Product {
  id: string;
  name: string;
  category: Exclude<Category, "전체">;
  platform: Platform;
  thumbnail: string;
  originalPrice?: number;
  avgPrice30d: number;
  currentPrice: number;
  lowestPriceAllTime: number;
  discountRate: number;
  has30dHistory?: boolean;
  updatedAt: string;
  updatedLabel: string;
  affiliateUrl: string;
  badgeNote?: string;
  priceHistory: PricePoint[];
}

export interface ProductPricingInfo {
  basis: "avg30d" | "original" | "none";
  referenceLabel: string;
  referencePrice: number;
  discountRate: number;
  savingsAmount: number;
  drop30dRate: number;
  drop30dAmount: number;
  origDiscountRate: number;
  origSavingsAmount: number;
  has30dHistory: boolean;
}

export const CATEGORIES: Category[] = [
  "전체",
  "생필품",
  "가전/디지털",
  "식품",
  "생활용품",
];

export const PLATFORM_FILTERS: PlatformFilter[] = ["전체", "쿠팡", "토스"];

export const POPULAR_KEYWORDS: string[] = [
  "기저귀",
  "생수",
  "에어팟",
  "과일",
  "핫팩",
  "커피",
  "화장지",
];

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "discount", label: "할인율 순" },
  { value: "latest", label: "최신 순" },
  { value: "price_asc", label: "낮은 가격 순" },
];

export function formatWon(price: number): string {
  return `${price.toLocaleString("ko-KR")}원`;
}

export function getProductPricing(product: Product): ProductPricingInfo {
  const has30dHistory =
    product.has30dHistory ?? product.priceHistory.length >= 2;

  const drop30dAmount =
    has30dHistory && product.avgPrice30d > product.currentPrice
      ? product.avgPrice30d - product.currentPrice
      : 0;
  const drop30dRate =
    drop30dAmount > 0 && product.avgPrice30d > 0
      ? Math.min(99, Math.max(1, Math.round((drop30dAmount / product.avgPrice30d) * 100)))
      : 0;

  const origSavingsAmount =
    product.originalPrice && product.originalPrice > product.currentPrice
      ? product.originalPrice - product.currentPrice
      : 0;
  const origDiscountRate =
    origSavingsAmount > 0 && product.originalPrice
      ? Math.min(
          99,
          Math.max(1, Math.round((origSavingsAmount / product.originalPrice) * 100))
        )
      : 0;

  if (drop30dAmount > 0) {
    return {
      basis: "avg30d",
      referenceLabel: "30일 평균",
      referencePrice: product.avgPrice30d,
      discountRate: drop30dRate,
      savingsAmount: drop30dAmount,
      drop30dRate,
      drop30dAmount,
      origDiscountRate,
      origSavingsAmount,
      has30dHistory,
    };
  }

  if (origSavingsAmount > 0 && product.originalPrice) {
    return {
      basis: "original",
      referenceLabel: "정가",
      referencePrice: product.originalPrice,
      discountRate: origDiscountRate,
      savingsAmount: origSavingsAmount,
      drop30dRate: 0,
      drop30dAmount: 0,
      origDiscountRate,
      origSavingsAmount,
      has30dHistory,
    };
  }

  return {
    basis: "none",
    referenceLabel: "30일 가격 추이 기록 중",
    referencePrice: product.avgPrice30d,
    discountRate: 0,
    savingsAmount: 0,
    drop30dRate: 0,
    drop30dAmount: 0,
    origDiscountRate: 0,
    origSavingsAmount: 0,
    has30dHistory,
  };
}
