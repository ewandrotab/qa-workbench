-- ============================================================================
-- QA Workbench — Biblioteca SQL: Tipos de parâmetros reutilizáveis
-- Execute este script no SQL Editor do Supabase Dashboard caso já tenha criado
-- as tabelas anteriormente.
-- ============================================================================

alter table public.sql_commands
  add column if not exists parameter_types jsonb not null default '{}'::jsonb;
