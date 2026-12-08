-- Run once in Supabase > SQL Editor. Creates the table the account page uses,
-- with row-level security so each person can only read and write their own row.
create table if not exists public.saved_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.saved_data enable row level security;
create policy "read own" on public.saved_data for select using (auth.uid() = user_id);
create policy "insert own" on public.saved_data for insert with check (auth.uid() = user_id);
create policy "update own" on public.saved_data for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own" on public.saved_data for delete using (auth.uid() = user_id);
