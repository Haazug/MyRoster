-- perfis
create table if not exists public.spotter_profiles(user_id uuid primary key references auth.users on delete cascade, username text not null, name text, avatar_url text, updated_at timestamptz not null default now());
alter table public.spotter_profiles add column if not exists avatar_url text;
create unique index if not exists spotter_profiles_username_key on public.spotter_profiles (lower(username));
-- definicoes (chat: all|followers|none; perfil privado)
create table if not exists public.spotter_settings(user_id uuid primary key references auth.users on delete cascade, chat_who text not null default 'all' check (chat_who in ('all','followers','none')), profile_private boolean not null default false);
-- bloqueios, mensagens
create table if not exists public.spotter_blocks(blocker uuid references auth.users on delete cascade, blocked uuid references auth.users on delete cascade, primary key(blocker,blocked));
create table if not exists public.spotter_messages(id uuid primary key default gen_random_uuid(), sender uuid not null references auth.users on delete cascade, recipient uuid not null references auth.users on delete cascade, body text not null check (char_length(body) between 1 and 1000), created_at timestamptz not null default now(), read boolean not null default false);
create index if not exists spotter_messages_rec_idx on public.spotter_messages(recipient,created_at desc);
create index if not exists spotter_messages_snd_idx on public.spotter_messages(sender,created_at desc);
-- seguir com pedidos (perfil privado)
alter table public.spotter_follows add column if not exists status text not null default 'accepted';
-- denuncias de utilizadores/mensagens
create table if not exists public.spotter_user_reports(id uuid primary key default gen_random_uuid(), reporter uuid not null references auth.users on delete cascade, reported uuid not null references auth.users on delete cascade, reason text, excerpt text, created_at timestamptz not null default now());
-- notificacoes
create table if not exists public.spotter_notifications(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, actor uuid references auth.users on delete set null, kind text not null check (kind in ('like','comment','follow','follow_request','follow_accept')), photo_id uuid references public.spotter_photos on delete cascade, body text, read boolean not null default false, created_at timestamptz not null default now());
create index if not exists spotter_notif_idx on public.spotter_notifications(user_id,created_at desc);
alter table public.spotter_profiles enable row level security; alter table public.spotter_settings enable row level security; alter table public.spotter_blocks enable row level security;
alter table public.spotter_messages enable row level security; alter table public.spotter_user_reports enable row level security; alter table public.spotter_notifications enable row level security;
-- politicas
drop policy if exists "perfis ver" on public.spotter_profiles; create policy "perfis ver" on public.spotter_profiles for select using (true);
drop policy if exists "perfil meu" on public.spotter_profiles; create policy "perfil meu" on public.spotter_profiles for insert to authenticated with check (user_id=auth.uid());
drop policy if exists "perfil editar" on public.spotter_profiles; create policy "perfil editar" on public.spotter_profiles for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
drop policy if exists "def ver" on public.spotter_settings; create policy "def ver" on public.spotter_settings for select using (true);
drop policy if exists "def meu" on public.spotter_settings; create policy "def meu" on public.spotter_settings for insert to authenticated with check (user_id=auth.uid());
drop policy if exists "def editar" on public.spotter_settings; create policy "def editar" on public.spotter_settings for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
drop policy if exists "bloq ver" on public.spotter_blocks; create policy "bloq ver" on public.spotter_blocks for select to authenticated using (blocker=auth.uid());
drop policy if exists "bloq meu" on public.spotter_blocks; create policy "bloq meu" on public.spotter_blocks for insert to authenticated with check (blocker=auth.uid());
drop policy if exists "bloq tirar" on public.spotter_blocks; create policy "bloq tirar" on public.spotter_blocks for delete to authenticated using (blocker=auth.uid());
create or replace function public.spotter_can_message(s uuid, r uuid) returns boolean language sql stable security definer set search_path=public as $$
 select not exists(select 1 from public.spotter_blocks b where b.blocker=r and b.blocked=s)
 and case coalesce((select chat_who from public.spotter_settings where user_id=r),'all')
  when 'all' then true
  when 'followers' then exists(select 1 from public.spotter_follows f where f.follower=s and f.followed=r and f.status='accepted')
  else false end $$;
drop policy if exists "msg ver" on public.spotter_messages; create policy "msg ver" on public.spotter_messages for select to authenticated using (sender=auth.uid() or recipient=auth.uid());
drop policy if exists "msg enviar" on public.spotter_messages; create policy "msg enviar" on public.spotter_messages for insert to authenticated with check (sender=auth.uid() and sender<>recipient and public.spotter_can_message(sender,recipient));
drop policy if exists "msg ler" on public.spotter_messages; create policy "msg ler" on public.spotter_messages for update to authenticated using (recipient=auth.uid()) with check (recipient=auth.uid());
drop policy if exists "msg apagar" on public.spotter_messages; create policy "msg apagar" on public.spotter_messages for delete to authenticated using (sender=auth.uid());
revoke update on public.spotter_messages from authenticated; grant update(read) on public.spotter_messages to authenticated;
drop policy if exists "seg aceitar" on public.spotter_follows; create policy "seg aceitar" on public.spotter_follows for update to authenticated using (followed=auth.uid()) with check (followed=auth.uid());
drop policy if exists "seg recusar" on public.spotter_follows; create policy "seg recusar" on public.spotter_follows for delete to authenticated using (followed=auth.uid());
revoke update on public.spotter_follows from authenticated; grant update(status) on public.spotter_follows to authenticated;
drop policy if exists "urep meu" on public.spotter_user_reports; create policy "urep meu" on public.spotter_user_reports for insert to authenticated with check (reporter=auth.uid());
drop policy if exists "notif ver" on public.spotter_notifications; create policy "notif ver" on public.spotter_notifications for select to authenticated using (user_id=auth.uid());
drop policy if exists "notif ler" on public.spotter_notifications; create policy "notif ler" on public.spotter_notifications for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
drop policy if exists "notif apagar" on public.spotter_notifications; create policy "notif apagar" on public.spotter_notifications for delete to authenticated using (user_id=auth.uid());
revoke update on public.spotter_notifications from authenticated; grant update(read) on public.spotter_notifications to authenticated;
-- fotos de perfis privados so para seguidores aceites
drop policy if exists "ver fotos" on public.spotter_photos;
create policy "ver fotos" on public.spotter_photos for select using (
 user_id=auth.uid() or (hidden=false and (
  not coalesce((select s.profile_private from public.spotter_settings s where s.user_id=spotter_photos.user_id),false)
  or exists(select 1 from public.spotter_follows f where f.follower=auth.uid() and f.followed=spotter_photos.user_id and f.status='accepted'))));
-- denuncias de fotos: 1 por pessoa; 3 denuncias escondem a foto
create unique index if not exists spotter_reports_uni on public.spotter_reports(photo_id,reporter);
create or replace function public.spotter_reports_hide() returns trigger language plpgsql security definer set search_path=public as $$
begin if (select count(distinct reporter) from public.spotter_reports where photo_id=new.photo_id)>=3 then update public.spotter_photos set hidden=true where id=new.photo_id; end if; return null; end $$;
drop trigger if exists spotter_reports_hide on public.spotter_reports;
create trigger spotter_reports_hide after insert on public.spotter_reports for each row execute function public.spotter_reports_hide();
-- seguir: estado automatico + notificacoes
create or replace function public.spotter_follow_status() returns trigger language plpgsql security definer set search_path=public as $$
begin if exists(select 1 from public.spotter_settings s where s.user_id=new.followed and s.profile_private) then new.status:='pending'; else new.status:='accepted'; end if; return new; end $$;
drop trigger if exists spotter_follow_status on public.spotter_follows;
create trigger spotter_follow_status before insert on public.spotter_follows for each row execute function public.spotter_follow_status();
create or replace function public.spotter_notify_follow() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into public.spotter_notifications(user_id,actor,kind) values(new.followed,new.follower,case when new.status='pending' then 'follow_request' else 'follow' end); return new; end $$;
drop trigger if exists spotter_notify_follow on public.spotter_follows;
create trigger spotter_notify_follow after insert on public.spotter_follows for each row execute function public.spotter_notify_follow();
create or replace function public.spotter_notify_accept() returns trigger language plpgsql security definer set search_path=public as $$
begin if old.status='pending' and new.status='accepted' then insert into public.spotter_notifications(user_id,actor,kind) values(new.follower,new.followed,'follow_accept'); end if; return new; end $$;
drop trigger if exists spotter_notify_accept on public.spotter_follows;
create trigger spotter_notify_accept after update of status on public.spotter_follows for each row execute function public.spotter_notify_accept();
create or replace function public.spotter_notify_like() returns trigger language plpgsql security definer set search_path=public as $$
declare o uuid; begin select user_id into o from public.spotter_photos where id=new.photo_id;
 if o is not null and o<>new.user_id then insert into public.spotter_notifications(user_id,actor,kind,photo_id) values(o,new.user_id,'like',new.photo_id); end if; return new; end $$;
drop trigger if exists spotter_notify_like on public.spotter_likes;
create trigger spotter_notify_like after insert on public.spotter_likes for each row execute function public.spotter_notify_like();
create or replace function public.spotter_notify_comment() returns trigger language plpgsql security definer set search_path=public as $$
declare o uuid; begin select user_id into o from public.spotter_photos where id=new.photo_id;
 if o is not null and o<>new.user_id then insert into public.spotter_notifications(user_id,actor,kind,photo_id,body) values(o,new.user_id,'comment',new.photo_id,left(new.body,80)); end if; return new; end $$;
drop trigger if exists spotter_notify_comment on public.spotter_comments;
create trigger spotter_notify_comment after insert on public.spotter_comments for each row execute function public.spotter_notify_comment();
-- fotos de perfil
insert into storage.buckets(id,name,public) values('spotter-avatars','spotter-avatars',true) on conflict (id) do nothing;
drop policy if exists "avatar ver" on storage.objects; create policy "avatar ver" on storage.objects for select using (bucket_id='spotter-avatars');
drop policy if exists "avatar subir" on storage.objects; create policy "avatar subir" on storage.objects for insert to authenticated with check (bucket_id='spotter-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "avatar trocar" on storage.objects; create policy "avatar trocar" on storage.objects for update to authenticated using (bucket_id='spotter-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
-- tempo real
do $$ begin alter publication supabase_realtime add table public.spotter_messages; exception when others then null; end $$;
do $$ begin alter publication supabase_realtime add table public.spotter_notifications; exception when others then null; end $$;
