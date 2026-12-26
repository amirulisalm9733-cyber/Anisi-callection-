alter table public.book_manuscripts add column if not exists category text;
alter table public.book_manuscripts add column if not exists pdf_storage_path text;
alter table public.book_manuscripts add column if not exists download_enabled boolean default true;
drop policy if exists "Public read published PDF books" on public.book_manuscripts;
create policy "Public read published PDF books" on public.book_manuscripts for select using (status='published' or public.is_store_admin());
drop policy if exists "Public read published book PDF objects" on storage.objects;
create policy "Public read published book PDF objects" on storage.objects for select using (bucket_id='book-files' and exists (select 1 from public.book_manuscripts b where b.pdf_storage_path=name and b.status='published'));
