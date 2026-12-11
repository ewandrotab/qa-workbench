-- ============================================================================
-- QA Workbench — Biblioteca SQL: Status do comando (Ativo / Inativo)
-- Execute este script no SQL Editor do Supabase Dashboard caso já tenha criado
-- as tabelas anteriormente.
-- ============================================================================

alter table public.sql_commands
  add column if not exists is_active boolean not null default true;

create index if not exists sql_commands_is_active_idx
  on public.sql_commands (is_active);
