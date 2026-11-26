create table if not exists public.spotter_photos(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users on delete cascade,
 author text, path text not null, caption text, registration text, airport text, aircraft_type text,
 declared_own boolean not null default true, hidden boolean not null default false,
 created_at timestamptz not null default now());
create table if not exists public.spotter_reports(
 id uuid primary key default gen_random_uuid(),
 photo_id uuid not null references public.spotter_photos on delete cascade,
 reporter uuid references auth.users on delete set null, reason text, created_at timestamptz not null default now());
alter table public.spotter_photos enable row level security;
alter table public.spotter_reports enable row level security;
drop policy if exists "ver fotos" on public.spotter_photos;
create policy "ver fotos" on public.spotter_photos for select using (hidden=false or user_id=auth.uid());
drop policy if exists "publicar" on public.spotter_photos;
create policy "publicar" on public.spotter_photos for insert to authenticated with check (user_id=auth.uid() and declared_own);
drop policy if exists "apagar as minhas" on public.spotter_photos;
create policy "apagar as minhas" on public.spotter_photos for delete to authenticated using (user_id=auth.uid());
drop policy if exists "denunciar" on public.spotter_reports;
create policy "denunciar" on public.spotter_reports for insert to authenticated with check (reporter=auth.uid());
insert into storage.buckets(id,name,public) values('spotter-photos','spotter-photos',true) on conflict (id) do nothing;
drop policy if exists "spotter upload" on storage.objects;
create policy "spotter upload" on storage.objects for insert to authenticated with check (bucket_id='spotter-photos' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "spotter apagar" on storage.objects;
create policy "spotter apagar" on storage.objects for delete to authenticated using (bucket_id='spotter-photos' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "spotter ver" on storage.objects;
create policy "spotter ver" on storage.objects for select using (bucket_id='spotter-photos');
