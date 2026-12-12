import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split("\n");
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  console.error(
    "NEXT_PUBLIC_SUPABASE_URL 및 SUPABASE_SERVICE_ROLE_KEY가 .env.local에 필요합니다."
  );
  process.exit(1);
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: product, error: productError } = await supabase
  .from("products")
  .insert({
    name: "제주 삼다수 그린 무라벨 생수 2L × 24병 (DB 연동 테스트)",
    category: "생필품",
    platform: "쿠팡",
    thumbnail_url: "/images/samdasoo-water.svg",
    avg_price_30d: 24800,
    current_price: 17850,
    lowest_price_all_time: 17500,
    discount_rate: 28,
    affiliate_url: "https://www.coupang.com/",
    badge_note: "로켓배송",
    is_active: true,
  })
  .select("id, name")
  .single();

if (productError || !product) {
  console.error("상품 삽입 실패:", productError?.message);
  process.exit(1);
}

const now = Date.now();
const dayMs = 24 * 60 * 60 * 1000;
const sampleLogs = [
  [28, 25600],
  [24, 24900],
  [20, 24800],
  [16, 25200],
  [12, 24500],
  [8, 24800],
  [4, 23900],
  [2, 21500],
  [1, 19800],
  [0, 17850],
].map(([daysAgo, price]) => ({
  product_id: product.id,
  price,
  recorded_at: new Date(now - daysAgo * dayMs).toISOString(),
}));

const { error: logsError } = await supabase.from("price_logs").insert(sampleLogs);

if (logsError) {
  console.error("가격 로그 삽입 실패:", logsError.message);
  process.exit(1);
}

console.log(`테스트 상품 삽입 완료: ${product.name} (${product.id})`);
