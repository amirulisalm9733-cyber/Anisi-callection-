-- ANISI CALLECTION: Supabase schema
-- Run this entire file in Supabase SQL Editor. Review policies before production.
create extension if not exists pgcrypto;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz default now()
);
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_bn text,
  description text,
  parent_id uuid references public.categories(id) on delete set null,
  sort_order int default 0,
  is_active boolean default true,
  created_at timestamptz default now()
);
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_bn text,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  price numeric(12,2) not null default 0,
  sale_price numeric(12,2) default 0,
  discount_percent numeric(5,2) default 0,
  unit text default 'Piece',
  stock numeric(12,3) default 0,
  sku text,
  image_url text,
  images jsonb default '[]'::jsonb,
  variants jsonb default '{}'::jsonb,
  metadata jsonb default '{}'::jsonb,
  is_featured boolean default false,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade,
  author text,
  publisher text,
  edition text,
  language text,
  pdf_price numeric(12,2) default 0,
  original_price numeric(12,2) default 0,
  pdf_enabled boolean default false,
  pdf_storage_path text,
  cover_url text,
  created_at timestamptz default now()
);
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  discount_percent numeric(5,2) default 0,
  starts_at timestamptz default now(),
  expires_at timestamptz,
  is_active boolean default true,
  created_at timestamptz default now()
);
create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text,
  body text,
  image_url text,
  target_url text,
  is_active boolean default true,
  sort_order int default 0,
  created_at timestamptz default now()
);
create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  title text,
  body text,
  starts_at timestamptz default now(),
  expires_at timestamptz,
  is_active boolean default true,
  created_at timestamptz default now()
);
create table if not exists public.site_settings (
  id int primary key default 1 check (id=1),
  whatsapp_number text default '919883196018',
  email text,
  address text,
  about_text text,
  announcement text,
  delivery_charge numeric(12,2) default 0,
  delivery_pincodes text[] default '{}',
  minimum_order numeric(12,2) default 0,
  cod_enabled boolean default true,
  theme text default 'emerald',
  privacy_policy text,
  return_policy text,
  terms text,
  updated_at timestamptz default now()
);
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  phone text not null,
  address text,
  notes text,
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(12,2) default 0,
  delivery_charge numeric(12,2) default 0,
  total numeric(12,2) default 0,
  status text default 'pending',
  payment_method text default 'whatsapp',
  created_at timestamptz default now()
);
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade,
  customer_name text,
  rating int check(rating between 1 and 5),
  review_text text,
  is_approved boolean default false,
  created_at timestamptz default now()
);
create table if not exists public.book_manuscripts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text,
  content text,
  category text,
  pdf_storage_path text,
  download_enabled boolean default true,
  status text default 'draft',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create table if not exists public.admin_activity (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users(id),
  action text,
  entity_type text,
  entity_id text,
  created_at timestamptz default now()
);

-- Enable RLS
do $$ declare t text; begin
 foreach t in array array['admins','categories','products','books','offers','banners','notices','site_settings','orders','reviews','book_manuscripts','admin_activity'] loop
  execute format('alter table public.%I enable row level security',t);
 end loop;
end $$;

-- Admin membership helper. Security definer avoids recursive RLS on admins.
create or replace function public.is_store_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.admins where user_id=auth.uid()) $$;

-- Public read policies
drop policy if exists "Public read active categories" on public.categories;
create policy "Public read active categories" on public.categories for select using (is_active=true or public.is_store_admin());
drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products for select using (is_active=true or public.is_store_admin());
drop policy if exists "Public read active offers" on public.offers;
create policy "Public read active offers" on public.offers for select using (is_active=true or public.is_store_admin());
drop policy if exists "Public read active banners" on public.banners;
create policy "Public read active banners" on public.banners for select using (is_active=true or public.is_store_admin());
drop policy if exists "Public read active notices" on public.notices;
create policy "Public read active notices" on public.notices for select using (is_active=true or public.is_store_admin());
drop policy if exists "Public read settings" on public.site_settings;
create policy "Public read settings" on public.site_settings for select using (true);
drop policy if exists "Public read approved reviews" on public.reviews;
create policy "Public read approved reviews" on public.reviews for select using (is_approved=true or public.is_store_admin());

drop policy if exists "Public read published PDF books" on public.book_manuscripts;
create policy "Public read published PDF books" on public.book_manuscripts for select using (status='published' or public.is_store_admin());

-- Admin all access
do $$ declare t text; begin
 foreach t in array array['admins','categories','products','books','offers','banners','notices','site_settings','orders','reviews','book_manuscripts','admin_activity'] loop
  execute format('drop policy if exists "Admins manage %I" on public.%I',t,t);
  execute format('create policy "Admins manage %I" on public.%I for all using (public.is_store_admin()) with check (public.is_store_admin())',t,t);
 end loop;
end $$;

-- Public order creation only. Customer cannot read/update orders.
drop policy if exists "Anyone can create order" on public.orders;
create policy "Anyone can create order" on public.orders for insert with check (
 char_length(customer_name) between 1 and 100 and
 char_length(phone) between 5 and 25 and
 jsonb_typeof(items)='array'
);

-- Public review submission; moderation required before public display.
drop policy if exists "Anyone can submit review" on public.reviews;
create policy "Anyone can submit review" on public.reviews for insert with check (
 rating between 1 and 5 and char_length(coalesce(customer_name,'')) between 1 and 80
);

-- Storage: public product images; private book PDFs.
insert into storage.buckets(id,name,public) values('product-images','product-images',true)
on conflict(id) do nothing;
insert into storage.buckets(id,name,public) values('book-files','book-files',false)
on conflict(id) do nothing;
drop policy if exists "Public view product images" on storage.objects;
create policy "Public view product images" on storage.objects for select using(bucket_id='product-images');
drop policy if exists "Admins upload product images" on storage.objects;
create policy "Admins upload product images" on storage.objects for insert with check(bucket_id in ('product-images','book-files') and public.is_store_admin());
drop policy if exists "Admins update storage" on storage.objects;
create policy "Admins update storage" on storage.objects for update using(public.is_store_admin()) with check(public.is_store_admin());
drop policy if exists "Admins delete storage" on storage.objects;
create policy "Admins delete storage" on storage.objects for delete using(public.is_store_admin());

-- Seed main categories and default settings
insert into public.categories(name,sort_order) values ('Books',1),('Clothing',2),('Foods',3)
on conflict do nothing;
insert into public.site_settings(id,whatsapp_number,cod_enabled,theme)
values(1,'919883196018',true,'emerald') on conflict(id) do nothing;

-- IMPORTANT: create an Auth user in Supabase Dashboard, then add its UUID:
-- insert into public.admins(user_id,display_name) values ('YOUR-AUTH-USER-UUID','Anisur Rahmani');

-- Website Editor fields (also usable on an existing installation)
alter table public.site_settings add column if not exists brand_name text, add column if not exists brand_tagline text, add column if not exists logo_url text, add column if not exists banner_url text, add column if not exists hero_title text, add column if not exists hero_text text, add column if not exists hero_eyebrow text;

-- Public visitors may read only PDF objects linked to a published book.
drop policy if exists "Public read published book PDF objects" on storage.objects;
create policy "Public read published book PDF objects" on storage.objects for select using (bucket_id='book-files' and exists (select 1 from public.book_manuscripts b where b.pdf_storage_path=name and b.status='published'));
-- Migration for existing databases
alter table public.book_manuscripts add column if not exists category text;
alter table public.book_manuscripts add column if not exists pdf_storage_path text;
alter table public.book_manuscripts add column if not exists download_enabled boolean default true;
