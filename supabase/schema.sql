-- ============================================================
-- 실시간 가격 급락 특가: Supabase 테이블 & 읽기 전용 RLS 설정 SQL
-- Supabase Dashboard > SQL Editor 에 전체 복사 후 Run 하세요.
-- ============================================================

-- 1. products 테이블 (특가 상품 목록)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('생필품', '가전/디지털', '식품', '생활용품')),
  platform text not null check (platform in ('쿠팡', '토스')),
  thumbnail_url text not null,
  original_price integer check (original_price is null or original_price >= 0),
  avg_price_30d integer not null check (avg_price_30d >= 0),
  current_price integer not null check (current_price >= 0),
  lowest_price_all_time integer not null check (lowest_price_all_time >= 0),
  discount_rate integer not null check (discount_rate >= 0 and discount_rate <= 100),
  affiliate_url text not null,
  badge_note text,
  external_id text,
  last_posted_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. price_logs 테이블 (상품별 가격 변동 이력)
create table if not exists public.price_logs (
  id bigint generated always as identity primary key,
  product_id uuid not null references public.products(id) on delete cascade,
  price integer not null check (price >= 0),
  recorded_at timestamptz not null default now()
);

-- 3. 조회 성능용 인덱스
create index if not exists idx_products_active_discount
  on public.products (is_active, discount_rate desc);

create index if not exists idx_products_category
  on public.products (category);

create index if not exists idx_products_updated_at
  on public.products (updated_at desc);

create index if not exists idx_price_logs_product_recorded
  on public.price_logs (product_id, recorded_at asc);

create unique index if not exists uq_products_platform_external_id
  on public.products (platform, external_id)
  where external_id is not null;

create index if not exists idx_products_threads_queue
  on public.products (is_active, discount_rate desc, last_posted_at);

-- 4. updated_at 자동 갱신 트리거
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row
  execute function public.set_updated_at();

-- 5. RLS(Row Level Security) 활성화 및 공개 읽기 전용(SELECT) 정책
revoke insert, update, delete on public.products from anon, authenticated;
revoke insert, update, delete on public.price_logs from anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.price_logs to anon, authenticated;

alter table public.products enable row level security;
alter table public.price_logs enable row level security;

drop policy if exists "Allow public read access to active products" on public.products;
create policy "Allow public read access to active products"
  on public.products
  for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Allow public read access to price_logs" on public.price_logs;
create policy "Allow public read access to price_logs"
  on public.price_logs
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.products p
      where p.id = price_logs.product_id
        and p.is_active = true
    )
  );

-- 참고:
-- INSERT / UPDATE / DELETE 정책을 anon, authenticated에 부여하지 않았으므로
-- 프론트엔드(anon key)에서는 읽기(SELECT)만 가능하며,
-- 데이터 등록·수정은 SQL Editor 또는 서버용 service_role key로만 수행됩니다.
