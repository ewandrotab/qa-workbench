-- ============================================================================
-- QA Workbench — Biblioteca SQL: Visibilidade por comando (Todos vs Privado)
-- Execute este script no SQL Editor do Supabase Dashboard caso já tenha criado
-- as tabelas anteriormente.
-- ============================================================================

alter table public.sql_commands
  add column if not exists is_public boolean not null default true;

create index if not exists sql_commands_visibility_idx
  on public.sql_commands (is_public, created_by);

-- Atualiza políticas RLS de sql_commands para respeitar is_public e created_by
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
