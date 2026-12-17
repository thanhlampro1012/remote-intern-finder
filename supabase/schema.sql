-- Schema cho Remote & Intern Finder — Fullstack Edition (Supabase PostgreSQL + RLS)
-- Chạy toàn bộ file này trong Supabase Dashboard -> SQL Editor

create table if not exists public.saved_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  saved boolean not null default true,
  status text not null default 'interested'
    check (status in ('none', 'interested', 'applied', 'interview', 'offer', 'ignored')),
  note text not null default '',
  snapshot jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create index if not exists idx_saved_items_user_updated
  on public.saved_items (user_id, updated_at desc);

alter table public.saved_items enable row level security;

drop policy if exists "saved_items_select_own" on public.saved_items;
create policy "saved_items_select_own"
  on public.saved_items
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "saved_items_insert_own" on public.saved_items;
create policy "saved_items_insert_own"
  on public.saved_items
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "saved_items_update_own" on public.saved_items;
create policy "saved_items_update_own"
  on public.saved_items
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "saved_items_delete_own" on public.saved_items;
create policy "saved_items_delete_own"
  on public.saved_items
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.alert_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  enabled boolean not null default true,
  levels text[] not null default array['Intern', 'Junior'],
  roles text[] not null default array['Fullstack'],
  keywords text not null default '',
  last_sent_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists idx_alert_subs_enabled
  on public.alert_subscriptions (enabled)
  where enabled = true;

alter table public.alert_subscriptions enable row level security;

drop policy if exists "alert_subscriptions_select_own" on public.alert_subscriptions;
create policy "alert_subscriptions_select_own"
  on public.alert_subscriptions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "alert_subscriptions_insert_own" on public.alert_subscriptions;
create policy "alert_subscriptions_insert_own"
  on public.alert_subscriptions
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "alert_subscriptions_update_own" on public.alert_subscriptions;
create policy "alert_subscriptions_update_own"
  on public.alert_subscriptions
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "alert_subscriptions_delete_own" on public.alert_subscriptions;
create policy "alert_subscriptions_delete_own"
  on public.alert_subscriptions
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete
  on table public.saved_items, public.alert_subscriptions
  to authenticated;
