-- Jalankan sekali di Supabase Dashboard > SQL Editor
create table if not exists public.experiments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  lab_id text not null,
  params jsonb not null default '{}',
  metrics jsonb not null default '{}',
  code text not null default '',
  note text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists public.progress (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  module_id text not null,
  done boolean not null default false,
  quiz_score int,
  primary key (user_id, module_id)
);
create table if not exists public.datasets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  path text not null unique,
  size_bytes bigint not null,
  created_at timestamptz not null default now()
);

alter table public.experiments enable row level security;
alter table public.progress enable row level security;
alter table public.datasets enable row level security;

create policy "milik sendiri" on public.experiments for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "milik sendiri" on public.progress for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "milik sendiri" on public.datasets for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.experiments, public.progress, public.datasets to authenticated;

-- Penyimpanan file (privat, folder per pengguna)
insert into storage.buckets (id, name, public) values ('datasets', 'datasets', false) on conflict do nothing;
create policy "unggah folder sendiri" on storage.objects for insert to authenticated
  with check (bucket_id = 'datasets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "baca folder sendiri" on storage.objects for select to authenticated
  using (bucket_id = 'datasets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "hapus folder sendiri" on storage.objects for delete to authenticated
  using (bucket_id = 'datasets' and (storage.foldername(name))[1] = auth.uid()::text);
