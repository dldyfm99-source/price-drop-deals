import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  type Category,
  type Platform,
  type PricePoint,
  type Product,
  getProductPricing,
} from "@/data/products";

interface PriceLogRow {
  price: number;
  recorded_at: string;
}

interface ProductRow {
  id: string;
  name: string;
  category: string;
  platform: string;
  thumbnail_url: string;
  original_price: number | null;
  avg_price_30d: number;
  current_price: number;
  lowest_price_all_time: number;
  discount_rate: number;
  affiliate_url: string;
  badge_note: string | null;
  updated_at: string;
  price_logs: PriceLogRow[] | null;
}

export type FetchDealsResult =
  | { status: "not_configured"; products: [] }
  | { status: "ready"; products: Product[] }
  | { status: "error"; products: []; message: string };

const VALID_CATEGORIES = new Set<Exclude<Category, "전체">>([
  "생필품",
  "가전/디지털",
  "식품",
  "생활용품",
]);

const NOISY_PATTERNS: RegExp[] = [
  /(입장권|이용권|티켓|교환권|금액권|예약권|숙박권|패키지권|뷔페권)/i,
  /^[♥♡★☆※\s]*스탠다드\s*$/,
  /^[A-Za-z]?[0-9]{1,2}\.\s*.*(입장권|이용권|한정수량)/,
];

const NON_FOOD_PATTERN =
  /(커피머신|정수기|에그찜기|전자레인지|주방저울|트레이|에어프라이어)/i;
const FOOD_PATTERN =
  /(로켓프레시|냉동|김치|묵은지|쭈꾸미|사과|딸기|과일|마늘|깻잎|두부|구운란|대란|계란|달걀|숙주|콩나물|오이|알배기|양배추|양파|대파|청경채|고추|버섯|파프리카|감자|고구마|식빵|빵|크래커|주스|두유|우유|요거트|생수|샘물|보리|탄산|음료|흰밥|햇반|육개장|캐모마일|만두|라면|과자|고기|삼겹살|닭가슴살)/i;
const ESSENTIALS_PATTERN =
  /(화장지|휴지|물티슈|기저귀|마스크|바디워시|샴푸|린스|치약|칫솔|세제|섬유유연제|건전지|핫팩|지퍼백|롤백|위생백)/i;

function isNoisyProductName(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return true;
  if (NOISY_PATTERNS.some((pattern) => pattern.test(trimmed))) return true;
  const meaningful = trimmed.replace(/[^가-힣a-zA-Z0-9]/g, "");
  return meaningful.length <= 4;
}

function refineCategory(
  name: string,
  dbCategory: string
): Exclude<Category, "전체"> {
  if (!NON_FOOD_PATTERN.test(name) && FOOD_PATTERN.test(name)) {
    return "식품";
  }
  if (!NON_FOOD_PATTERN.test(name) && ESSENTIALS_PATTERN.test(name)) {
    return "생필품";
  }
  if (VALID_CATEGORIES.has(dbCategory as Exclude<Category, "전체">)) {
    return dbCategory as Exclude<Category, "전체">;
  }
  return "생활용품";
}

function normalizePlatform(value: string): Platform {
  return value === "토스" ? "토스" : "쿠팡";
}

function formatChartDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${month}/${day}`;
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "방금 전";
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.max(0, Math.floor(diffMs / 60000));
  if (diffMin < 1) return "방금 전";
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}시간 전`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}일 전`;
}

function mapRowToProduct(row: ProductRow): Product {
  const sortedLogs = [...(row.price_logs ?? [])].sort(
    (a, b) =>
      new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime()
  );

  const has30dHistory = sortedLogs.length >= 2;
  const priceHistory: PricePoint[] =
    sortedLogs.length > 0
      ? sortedLogs.map((log) => ({
          date: formatChartDate(log.recorded_at),
          price: log.price,
        }))
      : [
          {
            date: formatChartDate(row.updated_at),
            price: row.current_price,
          },
        ];

  const baseProduct: Product = {
    id: row.id,
    name: row.name,
    category: refineCategory(row.name, row.category),
    platform: normalizePlatform(row.platform),
    thumbnail: row.thumbnail_url,
    originalPrice:
      row.original_price && row.original_price > row.current_price
        ? row.original_price
        : undefined,
    avgPrice30d: row.avg_price_30d,
    currentPrice: row.current_price,
    lowestPriceAllTime: row.lowest_price_all_time,
    discountRate: row.discount_rate,
    has30dHistory,
    updatedAt: row.updated_at,
    updatedLabel: formatRelativeTime(row.updated_at),
    affiliateUrl: row.affiliate_url,
    badgeNote: row.badge_note ?? undefined,
    priceHistory,
  };

  const pricing = getProductPricing(baseProduct);
  return {
    ...baseProduct,
    discountRate: pricing.discountRate,
  };
}

export async function fetchProductsFromSupabase(): Promise<FetchDealsResult> {
  if (!isSupabaseConfigured()) {
    return { status: "not_configured", products: [] };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { status: "not_configured", products: [] };
  }

  const { data, error } = await supabase
    .from("products")
    .select(
      `
      id,
      name,
      category,
      platform,
      thumbnail_url,
      original_price,
      avg_price_30d,
      current_price,
      lowest_price_all_time,
      discount_rate,
      affiliate_url,
      badge_note,
      updated_at,
      price_logs (
        price,
        recorded_at
      )
    `
    )
    .eq("is_active", true)
    .order("discount_rate", { ascending: false })
    .order("recorded_at", { referencedTable: "price_logs", ascending: true });

  if (error) {
    return {
      status: "error",
      products: [],
      message: error.message,
    };
  }

  const rows = (data ?? []) as unknown as ProductRow[];
  const cleanProducts = rows
    .filter((row) => !isNoisyProductName(row.name))
    .map(mapRowToProduct);

  return {
    status: "ready",
    products: cleanProducts,
  };
}
