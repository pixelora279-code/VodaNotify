-- Initial tenant-safe schema. Run in Supabase SQL Editor.
create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  transaction_type text not null check (transaction_type in ('deposit','withdrawal')),
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'EGP',
  reference_code text,
  source text not null default 'test' check (source in ('sms','notification','test')),
  status text not null default 'unverified' check (status in ('unverified','verified','rejected')),
  created_at timestamptz not null default now()
);
create table if not exists public.connected_devices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  device_name text not null,
  device_type text not null check (device_type in ('phone','computer','tablet')),
  last_seen timestamptz,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists wallet_transactions_owner_created_idx on public.wallet_transactions(owner_id,created_at desc);
create index if not exists connected_devices_owner_idx on public.connected_devices(owner_id);
alter table public.wallet_transactions enable row level security;
alter table public.connected_devices enable row level security;
drop policy if exists "Users read own transactions" on public.wallet_transactions;
create policy "Users read own transactions" on public.wallet_transactions for select to authenticated using (auth.uid() = owner_id);
drop policy if exists "Users read own devices" on public.connected_devices;
create policy "Users read own devices" on public.connected_devices for select to authenticated using (auth.uid() = owner_id);
-- No client-side INSERT/UPDATE/DELETE policies yet. Add controlled server-side ingestion
-- and invitation/admin workflows before enabling writes. Never expose service_role keys.
