-- ============================================================
-- 테스트용 상품 1개 + 가격 변동 로그 삽입 SQL
-- (schema.sql 실행 후 테스트할 때 사용)
-- ============================================================

with inserted_product as (
  insert into public.products (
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
    is_active
  )
  values (
    '제주 삼다수 그린 무라벨 생수 2L × 24병 (DB 연동 테스트)',
    '생필품',
    '쿠팡',
    '/images/samdasoo-water.svg',
    24800,
    17850,
    17500,
    28,
    'https://www.coupang.com/',
    '로켓배송',
    true
  )
  returning id
)
insert into public.price_logs (product_id, price, recorded_at)
select id, price, now() - (days_ago || ' days')::interval
from inserted_product
cross join (
  values
    (28, 25600),
    (24, 24900),
    (20, 24800),
    (16, 25200),
    (12, 24500),
    (8, 24800),
    (4, 23900),
    (2, 21500),
    (1, 19800),
    (0, 17850)
) as logs(days_ago, price);
