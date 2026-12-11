-- ============================================================================
-- QA Workbench — Biblioteca SQL: Autor do cadastro e da última alteração
-- Execute este script no SQL Editor do Supabase Dashboard caso já tenha criado
-- as tabelas anteriormente.
-- ============================================================================

alter table public.sql_commands
  add column if not exists created_by_name text,
  add column if not exists updated_by_name text;

-- Preenche o autor dos comandos já existentes a partir de auth.users
update public.sql_commands c
set created_by_name = coalesce(
  nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
  nullif(trim(u.raw_user_meta_data->>'name'), ''),
  u.email
)
from auth.users u
where c.created_by = u.id
  and (c.created_by_name is null or trim(c.created_by_name) = '');
