export type Platform = "쿠팡" | "토스";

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
  avgPrice30d: number;
  currentPrice: number;
  lowestPriceAllTime: number;
  discountRate: number;
  updatedAt: string; // ISO timestamp for "최신 순" sorting
  updatedLabel: string; // e.g., "방금 전", "7분 전"
  affiliateUrl: string;
  badgeNote?: string; // e.g., "역대 최저가", "로켓배송", "무료배송"
  priceHistory: PricePoint[];
}

export const CATEGORIES: Category[] = [
  "전체",
  "생필품",
  "가전/디지털",
  "식품",
  "생활용품",
];

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "discount", label: "할인율 순" },
  { value: "latest", label: "최신 순" },
  { value: "price_asc", label: "낮은 가격 순" },
];

export const SAMPLE_PRODUCTS: Product[] = [
  {
    id: "bibigo-dumpling-2pack",
    name: "비비고 왕교자 만두 1.05kg × 2봉 (총 2.1kg)",
    category: "식품",
    platform: "토스",
    thumbnail: "/images/bibigo-dumpling.svg",
    avgPrice30d: 19900,
    currentPrice: 12900,
    lowestPriceAllTime: 12900,
    discountRate: 35,
    updatedAt: "2026-12-12T22:35:00+09:00",
    updatedLabel: "3분 전",
    affiliateUrl: "https://shopping.toss.im/",
    badgeNote: "역대 최저가",
    priceHistory: [
      { date: "11/14", price: 20400 },
      { date: "11/17", price: 19900 },
      { date: "11/20", price: 20900 },
      { date: "11/23", price: 19500 },
      { date: "11/26", price: 19900 },
      { date: "11/29", price: 21200 },
      { date: "12/02", price: 19800 },
      { date: "12/05", price: 18900 },
      { date: "12/08", price: 19900 },
      { date: "12/10", price: 17500 },
      { date: "12/11", price: 15900 },
      { date: "12/12", price: 12900 },
    ],
  },
  {
    id: "downy-indoor-dry-3pack",
    name: "다우니 초고농축 섬유유연제 실내건조 프레시클린 1L × 3개",
    category: "생활용품",
    platform: "토스",
    thumbnail: "/images/downy-softener.svg",
    avgPrice30d: 22400,
    currentPrice: 14900,
    lowestPriceAllTime: 14900,
    discountRate: 33,
    updatedAt: "2026-12-12T22:28:00+09:00",
    updatedLabel: "10분 전",
    affiliateUrl: "https://shopping.toss.im/",
    badgeNote: "역대 최저가",
    priceHistory: [
      { date: "11/14", price: 22900 },
      { date: "11/17", price: 22400 },
      { date: "11/20", price: 23100 },
      { date: "11/23", price: 21900 },
      { date: "11/26", price: 22400 },
      { date: "11/29", price: 22800 },
      { date: "12/02", price: 21500 },
      { date: "12/05", price: 22400 },
      { date: "12/08", price: 21900 },
      { date: "12/10", price: 19800 },
      { date: "12/11", price: 18900 },
      { date: "12/12", price: 14900 },
    ],
  },
  {
    id: "codi-tissue-30roll-2pack",
    name: "코디 순수 3겹 데코 화장지 30m × 30롤 (2팩, 총 60롤)",
    category: "생필품",
    platform: "토스",
    thumbnail: "/images/codi-tissue.svg",
    avgPrice30d: 31500,
    currentPrice: 21400,
    lowestPriceAllTime: 20900,
    discountRate: 32,
    updatedAt: "2026-12-12T22:18:00+09:00",
    updatedLabel: "20분 전",
    affiliateUrl: "https://shopping.toss.im/",
    badgeNote: "무료배송",
    priceHistory: [
      { date: "11/14", price: 32400 },
      { date: "11/17", price: 31800 },
      { date: "11/20", price: 31500 },
      { date: "11/23", price: 32900 },
      { date: "11/26", price: 30900 },
      { date: "11/29", price: 31500 },
      { date: "12/02", price: 29900 },
      { date: "12/05", price: 31200 },
      { date: "12/08", price: 31500 },
      { date: "12/10", price: 27900 },
      { date: "12/11", price: 25400 },
      { date: "12/12", price: 21400 },
    ],
  },
  {
    id: "galaxy-buds3-pro",
    name: "삼성전자 갤럭시 버즈3 프로 블루투스 이어폰 화이트 SM-R630",
    category: "가전/디지털",
    platform: "쿠팡",
    thumbnail: "/images/galaxy-buds.svg",
    avgPrice30d: 249000,
    currentPrice: 169000,
    lowestPriceAllTime: 165000,
    discountRate: 32,
    updatedAt: "2026-12-12T22:32:00+09:00",
    updatedLabel: "6분 전",
    affiliateUrl: "https://www.coupang.com/",
    badgeNote: "로켓배송",
    priceHistory: [
      { date: "11/14", price: 259000 },
      { date: "11/17", price: 254000 },
      { date: "11/20", price: 249000 },
      { date: "11/23", price: 245000 },
      { date: "11/26", price: 252000 },
      { date: "11/29", price: 249000 },
      { date: "12/02", price: 239000 },
      { date: "12/05", price: 244000 },
      { date: "12/08", price: 238000 },
      { date: "12/10", price: 219000 },
      { date: "12/11", price: 199000 },
      { date: "12/12", price: 169000 },
    ],
  },
  {
    id: "samdasoo-2l-24pack",
    name: "제주 삼다수 그린 무라벨 생수 2L × 24병 (총 48L)",
    category: "생필품",
    platform: "쿠팡",
    thumbnail: "/images/samdasoo-water.svg",
    avgPrice30d: 24800,
    currentPrice: 17850,
    lowestPriceAllTime: 17500,
    discountRate: 28,
    updatedAt: "2026-12-12T22:37:00+09:00",
    updatedLabel: "방금 전",
    affiliateUrl: "https://www.coupang.com/",
    badgeNote: "로켓배송",
    priceHistory: [
      { date: "11/14", price: 25600 },
      { date: "11/17", price: 24900 },
      { date: "11/20", price: 24800 },
      { date: "11/23", price: 25200 },
      { date: "11/26", price: 24500 },
      { date: "11/29", price: 24800 },
      { date: "12/02", price: 23900 },
      { date: "12/05", price: 24800 },
      { date: "12/08", price: 24200 },
      { date: "12/10", price: 22900 },
      { date: "12/11", price: 20500 },
      { date: "12/12", price: 17850 },
    ],
  },
  {
    id: "airpods-4-anc",
    name: "Apple 에어팟 4세대 액티브 노이즈 캔슬링 탑재 정품",
    category: "가전/디지털",
    platform: "쿠팡",
    thumbnail: "/images/airpods-4.svg",
    avgPrice30d: 259000,
    currentPrice: 194000,
    lowestPriceAllTime: 194000,
    discountRate: 25,
    updatedAt: "2026-12-12T22:12:00+09:00",
    updatedLabel: "26분 전",
    affiliateUrl: "https://www.coupang.com/",
    badgeNote: "역대 최저가",
    priceHistory: [
      { date: "11/14", price: 265000 },
      { date: "11/17", price: 262000 },
      { date: "11/20", price: 259000 },
      { date: "11/23", price: 259000 },
      { date: "11/26", price: 264000 },
      { date: "11/29", price: 259000 },
      { date: "12/02", price: 255000 },
      { date: "12/05", price: 259000 },
      { date: "12/08", price: 249000 },
      { date: "12/10", price: 239000 },
      { date: "12/11", price: 219000 },
      { date: "12/12", price: 194000 },
    ],
  },
];

export function formatWon(price: number): string {
  return `${price.toLocaleString("ko-KR")}원`;
}
