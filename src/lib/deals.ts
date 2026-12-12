import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import type { Category, Platform, PricePoint, Product } from "@/data/products";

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

function normalizeCategory(value: string): Exclude<Category, "전체"> {
  if (VALID_CATEGORIES.has(value as Exclude<Category, "전체">)) {
    return value as Exclude<Category, "전체">;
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

  return {
    id: row.id,
    name: row.name,
    category: normalizeCategory(row.category),
    platform: normalizePlatform(row.platform),
    thumbnail: row.thumbnail_url,
    avgPrice30d: row.avg_price_30d,
    currentPrice: row.current_price,
    lowestPriceAllTime: row.lowest_price_all_time,
    discountRate: row.discount_rate,
    updatedAt: row.updated_at,
    updatedLabel: formatRelativeTime(row.updated_at),
    affiliateUrl: row.affiliate_url,
    badgeNote: row.badge_note ?? undefined,
    priceHistory,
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
  return {
    status: "ready",
    products: rows.map(mapRowToProduct),
  };
}
