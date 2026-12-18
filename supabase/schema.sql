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

create table if not exists public.page_events (
  id bigint generated always as identity primary key,
  session_id text not null check (char_length(session_id) between 8 and 64),
  event_type text not null check (event_type in ('pageview', 'tab_switch', 'kanban_open', 'bookmark', 'search', 'auth_open')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_page_events_created
  on public.page_events (created_at desc);

create index if not exists idx_page_events_type_created
  on public.page_events (event_type, created_at desc);

alter table public.page_events enable row level security;

drop policy if exists "page_events_insert_public" on public.page_events;
create policy "page_events_insert_public"
  on public.page_events
  for insert
  to anon, authenticated
  with check (char_length(session_id) between 8 and 64);

grant usage, select on sequence public.page_events_id_seq to anon, authenticated;
grant insert on table public.page_events to anon, authenticated;
