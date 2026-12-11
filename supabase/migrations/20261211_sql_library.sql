-- ============================================================================
-- QA Workbench — Biblioteca SQL (Categorias, Comandos SQL e Favoritos)
-- Execute este script no SQL Editor do Supabase Dashboard.
-- ============================================================================

create table if not exists public.sql_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  normalized_name text not null,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists sql_categories_normalized_name_uidx
  on public.sql_categories (normalized_name);

create table if not exists public.sql_commands (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category_id uuid references public.sql_categories(id) on delete set null,
  tags text[] not null default '{}',
  description text not null default '',
  sql_code text not null,
  is_public boolean not null default true,
  is_active boolean not null default true,
  parameter_types jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_by_name text,
  updated_by_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists sql_commands_category_id_idx
  on public.sql_commands (category_id);

create index if not exists sql_commands_updated_at_idx
  on public.sql_commands (updated_at desc);

create index if not exists sql_commands_visibility_idx
  on public.sql_commands (is_public, created_by);

create index if not exists sql_commands_is_active_idx
  on public.sql_commands (is_active);

create table if not exists public.sql_command_favorites (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  command_id uuid not null references public.sql_commands(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, command_id)
);

alter table public.sql_categories enable row level security;
alter table public.sql_commands enable row level security;
alter table public.sql_command_favorites enable row level security;

-- Políticas para sql_categories
drop policy if exists "sql_categories_select_authenticated" on public.sql_categories;
create policy "sql_categories_select_authenticated"
  on public.sql_categories for select
  to authenticated
  using (true);

drop policy if exists "sql_categories_insert_authenticated" on public.sql_categories;
create policy "sql_categories_insert_authenticated"
  on public.sql_categories for insert
  to authenticated
  with check (true);

drop policy if exists "sql_categories_update_authenticated" on public.sql_categories;
create policy "sql_categories_update_authenticated"
  on public.sql_categories for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "sql_categories_delete_authenticated" on public.sql_categories;
create policy "sql_categories_delete_authenticated"
  on public.sql_categories for delete
  to authenticated
  using (true);

-- Políticas para sql_commands (públicos para autenticados; privados apenas para o autor)
drop policy if exists "sql_commands_select_authenticated" on public.sql_commands;
create policy "sql_commands_select_authenticated"
  on public.sql_commands for select
  to authenticated
  using (is_public = true or created_by = auth.uid());

drop policy if exists "sql_commands_insert_authenticated" on public.sql_commands;
create policy "sql_commands_insert_authenticated"
  on public.sql_commands for insert
  to authenticated
  with check (created_by = auth.uid() or created_by is null);

drop policy if exists "sql_commands_update_authenticated" on public.sql_commands;
create policy "sql_commands_update_authenticated"
  on public.sql_commands for update
  to authenticated
  using (is_public = true or created_by = auth.uid())
  with check (is_public = true or created_by = auth.uid());

drop policy if exists "sql_commands_delete_authenticated" on public.sql_commands;
create policy "sql_commands_delete_authenticated"
  on public.sql_commands for delete
  to authenticated
  using (is_public = true or created_by = auth.uid());

-- Políticas para sql_command_favorites
drop policy if exists "sql_command_favorites_select_own" on public.sql_command_favorites;
create policy "sql_command_favorites_select_own"
  on public.sql_command_favorites for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "sql_command_favorites_insert_own" on public.sql_command_favorites;
create policy "sql_command_favorites_insert_own"
  on public.sql_command_favorites for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "sql_command_favorites_delete_own" on public.sql_command_favorites;
create policy "sql_command_favorites_delete_own"
  on public.sql_command_favorites for delete
  to authenticated
  using (auth.uid() = user_id);
