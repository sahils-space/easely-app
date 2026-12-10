-- Supabase / PostgreSQL Schema for Easely Multi-Vendor Marketplace
-- Run this in Supabase SQL Editor -> New query -> Run.

create table if not exists categories (
  id text primary key,
  slug text unique not null,
  name text not null,
  short_name text not null,
  icon text not null,
  color text not null,
  subcategories text[] default '{}',
  quick_delivery_eligible boolean default true
);

create table if not exists sellers (
  id text primary key,
  store_name text not null,
  owner_name text not null,
  phone text not null,
  email text not null,
  district text not null,
  pincode text not null,
  primary_category text not null,
  status text check (status in ('payment_required', 'pending', 'active', 'blocked', 'rejected')) not null default 'payment_required',
  is_official_verified boolean default false,
  registration_fee_paid boolean default false,
  registration_fee_amount numeric(10,2) default 500,
  fee_payment_method text,
  fee_transaction_ref text,
  fee_paid_at text,
  block_reason text,
  warnings text[] default '{}',
  custom_commission_pct numeric(5,2),
  rating numeric(3,2) default 4.5,
  fulfillment_rate integer default 100,
  joined_at text
);

create table if not exists products (
  id text primary key,
  slug text unique not null,
  seller_id text references sellers(id),
  title text not null,
  brand text not null,
  category_slug text references categories(slug),
  subcategory text not null,
  description text not null,
  highlights text[] default '{}',
  specs jsonb default '{}'::jsonb,
  images text[] default '{}',
  variants jsonb not null default '[]'::jsonb,
  rating numeric(3,2) default 4.5,
  review_count integer default 0,
  reviews jsonb default '[]'::jsonb,
  tags text[] default '{}',
  quick_delivery boolean default true,
  is_active boolean default true,
  created_at timestamptz default now()
);

create table if not exists delivery_zones (
  id text primary key,
  pincode text unique not null,
  town text not null,
  district text not null,
  state text not null,
  delivery_type text check (delivery_type in ('quick', 'standard')) not null,
  eta_text text not null,
  delivery_fee numeric(10,2) default 29,
  free_above numeric(10,2) default 299,
  cod_enabled boolean default true,
  is_serviceable boolean default true
);

create table if not exists coupons (
  id text primary key,
  code text unique not null,
  description text not null,
  discount_type text check (discount_type in ('flat', 'percent')) not null,
  discount_value numeric(10,2) not null,
  min_order numeric(10,2) default 0,
  max_discount numeric(10,2),
  is_active boolean default true
);

create table if not exists hero_banners (
  id text primary key,
  title text not null,
  subtitle text not null,
  badge text not null,
  cta_text text not null,
  cta_link text not null,
  bg_gradient text not null,
  is_active boolean default true
);

create table if not exists orders (
  id text primary key,
  customer_id text not null,
  customer_name text not null,
  customer_phone text not null,
  address jsonb not null,
  items jsonb not null,
  subtotal numeric(10,2) not null,
  product_discount numeric(10,2) default 0,
  coupon_code text,
  coupon_discount numeric(10,2) default 0,
  delivery_fee numeric(10,2) default 0,
  total numeric(10,2) not null,
  payment_method text not null,
  payment_status text not null,
  status text not null,
  eta_text text not null,
  delivery_slot text not null,
  timeline jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

create table if not exists payout_ledger (
  id text primary key,
  order_id text references orders(id),
  seller_id text references sellers(id),
  seller_name text not null,
  gross_amount numeric(10,2) not null,
  commission_pct numeric(5,2) not null,
  platform_commission numeric(10,2) not null,
  delivery_fee numeric(10,2) default 0,
  net_seller_payout numeric(10,2) not null,
  status text check (status in ('Pending', 'Settled')) not null default 'Pending',
  transaction_ref text,
  settled_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists product_reports (
  id text primary key,
  product_id text references products(id),
  product_title text not null,
  seller_id text references sellers(id),
  seller_name text not null,
  reason text not null,
  notes text not null,
  reporter_name text not null,
  status text check (status in ('Open', 'Under Review', 'Dismissed', 'Actioned')) not null default 'Open',
  resolution_note text,
  created_at timestamptz default now()
);
