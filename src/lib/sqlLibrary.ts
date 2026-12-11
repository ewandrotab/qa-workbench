export const UNCATEGORIZED_LABEL = 'Sem categoria';

export interface SqlCategoryRecord {
  id: string;
  name: string;
  normalized_name: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export type SqlParameterType = 'integer' | 'competencia' | 'text';
export type SqlParameterTypeMap = Record<string, SqlParameterType>;

export interface SqlDetectedParameter {
  name: string;
  marker: string;
  occurrenceCount: number;
}

export interface SqlParameterValidation {
  valid: boolean;
  error: string | null;
  formattedSql: string | null;
}

export interface SqlParameterEvaluation {
  parameters: SqlDetectedParameter[];
  resolvedTypes: SqlParameterTypeMap;
  validations: Record<string, SqlParameterValidation>;
  allValid: boolean;
  previewSql: string;
  filledSql: string | null;
}

export const SQL_PARAMETER_TYPE_LABELS: Readonly<Record<SqlParameterType, string>> = {
  integer: 'Número inteiro',
  competencia: 'Competência (MM/AAAA)',
  text: 'Texto',
};

export interface SqlCommandRecord {
  id: string;
  name: string;
  category_id: string | null;
  tags: string[];
  description: string;
  sql_code: string;
  is_public: boolean;
  is_active: boolean;
  parameter_types: SqlParameterTypeMap;
  created_by: string | null;
  created_by_name: string | null;
  updated_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export type SqlSortOption = 'recent' | 'name_asc';

export type SqlSidebarFilter =
  | { type: 'all' }
  | { type: 'favorites' }
  | { type: 'private' }
  | { type: 'inactive' }
  | { type: 'uncategorized' }
  | { type: 'category'; categoryId: string };

export interface SqlFilterOptions {
  search: string;
  filter: SqlSidebarFilter;
  sort: SqlSortOption;
  favoriteIds: ReadonlySet<string>;
  categoryMap: ReadonlyMap<string, SqlCategoryRecord>;
}

export type SqlEmptyStateKind =
  | 'library_empty'
  | 'search_empty'
  | 'favorites_empty'
  | 'private_empty'
  | 'inactive_empty'
  | 'category_empty';

export type SqlTokenType =
  | 'plain'
  | 'keyword'
  | 'comment'
  | 'string'
  | 'parameter';

export interface SqlToken {
  type: SqlTokenType;
  value: string;
}

export interface SqlHighlightedLine {
  lineNumber: number;
  tokens: SqlToken[];
}

export interface CategoryValidationResult {
  valid: boolean;
  trimmedName: string;
  normalizedName: string;
  error?: string;
}

/**
 * Remove espaços extras nas pontas, acentos e converte para minúsculas
 * para comparações insensíveis a caixa e acentuação.
 */
export function normalizeForComparison(value: string): string {
  return value
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

const NORMALIZED_UNCATEGORIZED = normalizeForComparison(UNCATEGORIZED_LABEL);

export function isReservedUncategorizedName(name: string): boolean {
  return normalizeForComparison(name) === NORMALIZED_UNCATEGORIZED;
}

export function sortCategoriesByName(
  categories: readonly SqlCategoryRecord[]
): SqlCategoryRecord[] {
  return [...categories].sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })
  );
}

/**
 * Valida o nome de uma categoria para cadastro ou renomeação.
 * - Exige nome não vazio (após trim)
 * - Bloqueia o nome reservado do sistema ("Sem categoria")
 * - Bloqueia duplicidade ignorando maiúsculas, minúsculas e acentos
 * - Permite alterar apenas acentuação/capitalização da própria categoria (via excludeCategoryId)
 */
export function validateCategoryName(
  rawName: string,
  existingCategories: readonly SqlCategoryRecord[],
  excludeCategoryId?: string
): CategoryValidationResult {
  const trimmedName = rawName.trim();
  const normalizedName = normalizeForComparison(trimmedName);

  if (!trimmedName) {
    return {
      valid: false,
      trimmedName,
      normalizedName,
      error: 'Informe o nome da categoria.',
    };
  }

  if (normalizedName === NORMALIZED_UNCATEGORIZED) {
    return {
      valid: false,
      trimmedName,
      normalizedName,
      error: `“${UNCATEGORIZED_LABEL}” é uma opção reservada do sistema.`,
    };
  }

  const duplicate = existingCategories.find(
    (cat) =>
      cat.id !== excludeCategoryId &&
      normalizeForComparison(cat.name) === normalizedName
  );

  if (duplicate) {
    return {
      valid: false,
      trimmedName,
      normalizedName,
      error: `Já existe uma categoria cadastrada com o nome “${duplicate.name}”.`,
    };
  }

  return {
    valid: true,
    trimmedName,
    normalizedName,
  };
}

/**
 * Converte uma string de tags separadas por vírgula em um array limpo,
 * removendo entradas vazias e duplicadas (ignorando maiúsculas/acentos).
 */
export function parseTagsInput(raw: string): string[] {
  const parts = raw.split(',');
  const result: string[] = [];
  const seen = new Set<string>();

  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const key = normalizeForComparison(trimmed);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }

  return result;
}

export function formatTagsInput(tags: readonly string[]): string {
  return tags.join(', ');
}

export function resolveCommandCategoryName(
  command: Pick<SqlCommandRecord, 'category_id'>,
  categoryMap: ReadonlyMap<string, SqlCategoryRecord>
): string {
  if (!command.category_id) {
    return UNCATEGORIZED_LABEL;
  }
  return categoryMap.get(command.category_id)?.name ?? UNCATEGORIZED_LABEL;
}

export function filterAndSortSqlCommands(
  commands: readonly SqlCommandRecord[],
  options: SqlFilterOptions
): SqlCommandRecord[] {
  const normalizedQuery = normalizeForComparison(options.search);

  const filtered = commands.filter((cmd) => {
    if (options.filter.type === 'inactive') {
      if (cmd.is_active) return false;
    } else {
      // Demais visões exibem apenas comandos ativos, separando os inativos em sua própria lista
      if (!cmd.is_active) return false;
    }

    if (options.filter.type === 'favorites' && !options.favoriteIds.has(cmd.id)) {
      return false;
    }

    if (options.filter.type === 'private' && cmd.is_public) {
      return false;
    }

    if (options.filter.type === 'uncategorized') {
      const hasValidCategory =
        cmd.category_id !== null && options.categoryMap.has(cmd.category_id);
      if (hasValidCategory) {
        return false;
      }
    }

    if (options.filter.type === 'category') {
      if (cmd.category_id !== options.filter.categoryId) {
        return false;
      }
    }

    if (!normalizedQuery) {
      return true;
    }

    const categoryName = resolveCommandCategoryName(cmd, options.categoryMap);
    const haystack = normalizeForComparison(
      `${cmd.name} ${cmd.description} ${categoryName} ${cmd.tags.join(' ')} ${cmd.sql_code}`
    );

    return haystack.includes(normalizedQuery);
  });

  if (options.sort === 'name_asc') {
    return [...filtered].sort((a, b) =>
      a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })
    );
  }

  // 'recent': mais recentes pela data da última edição (updated_at desc)
  return [...filtered].sort((a, b) => {
    const timeDiff =
      new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    if (timeDiff !== 0) return timeDiff;
    return a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
  });
}

export function getSqlEmptyStateKind(params: {
  totalCommands: number;
  filteredCount: number;
  search: string;
  filter: SqlSidebarFilter;
}): SqlEmptyStateKind | null {
  if (params.filteredCount > 0) return null;
  if (params.search.trim().length > 0) return 'search_empty';
  if (params.filter.type === 'inactive') return 'inactive_empty';
  if (params.totalCommands === 0) return 'library_empty';
  if (params.filter.type === 'favorites') return 'favorites_empty';
  if (params.filter.type === 'private') return 'private_empty';
  return 'category_empty';
}

export function formatUpdatedAtPtBr(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return 'Data indisponível';
  }
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Palavras-chave SQL / T-SQL (SQL Server) para destaque de sintaxe.
 */
const SQL_KEYWORDS = new Set<string>([
  'ADD', 'ALL', 'ALTER', 'AND', 'ANY', 'APPLY', 'AS', 'ASC', 'AUTHORIZATION',
  'AVG', 'BACKUP', 'BEGIN', 'BETWEEN', 'BIGINT', 'BINARY', 'BIT', 'BREAK',
  'BROWSE', 'BULK', 'BY', 'CASCADE', 'CASE', 'CAST', 'CATCH', 'CHAR',
  'CHARINDEX', 'CHECK', 'CHECKPOINT', 'CLOSE', 'CLUSTERED', 'COALESCE',
  'COLLATE', 'COLUMN', 'COMMIT', 'COMPUTE', 'CONCAT', 'CONSTRAINT', 'CONTAINS',
  'CONTINUE', 'CONVERT', 'COUNT', 'CREATE', 'CROSS', 'CURRENT', 'CURRENT_DATE',
  'CURRENT_TIME', 'CURRENT_TIMESTAMP', 'CURRENT_USER', 'CURSOR', 'DATABASE',
  'DATE', 'DATEADD', 'DATEDIFF', 'DATENAME', 'DATEPART', 'DATETIME',
  'DATETIME2', 'DBCC', 'DEALLOCATE', 'DECIMAL', 'DECLARE', 'DEFAULT', 'DELETE',
  'DENSE_RANK', 'DENY', 'DESC', 'DISTINCT', 'DISTRIBUTED', 'DOUBLE', 'DROP',
  'ELSE', 'END', 'ESCAPE', 'EXCEPT', 'EXEC', 'EXECUTE', 'EXISTS', 'EXIT',
  'FETCH', 'FILE', 'FILLFACTOR', 'FLOAT', 'FOR', 'FOREIGN', 'FORMAT', 'FROM',
  'FULL', 'FUNCTION', 'GETDATE', 'GETUTCDATE', 'GO', 'GOTO', 'GRANT', 'GROUP',
  'HAVING', 'IDENTITY', 'IF', 'IIF', 'IN', 'INDEX', 'INNER', 'INSERT', 'INT',
  'INTEGER', 'INTERSECT', 'INTO', 'IS', 'ISNULL', 'JOIN', 'KEY', 'LAG', 'LEAD',
  'LEFT', 'LEN', 'LIKE', 'LIMIT', 'LOWER', 'LTRIM', 'MAX', 'MERGE', 'MIN',
  'MONEY', 'NCHAR', 'NEXT', 'NOCHECK', 'NOLOCK', 'NONCLUSTERED', 'NOT', 'NULL',
  'NULLIF', 'NUMERIC', 'NVARCHAR', 'OF', 'OFF', 'OFFSET', 'ON', 'ONLY', 'OPEN',
  'OPTION', 'OR', 'ORDER', 'OUTER', 'OUTPUT', 'OVER', 'PARTITION', 'PERCENT',
  'PIVOT', 'PLAN', 'PRIMARY', 'PRINT', 'PROC', 'PROCEDURE', 'PUBLIC',
  'RAISERROR', 'RANK', 'READ', 'READONLY', 'REAL', 'RECONFIGURE', 'REFERENCES',
  'REPLACE', 'REPLICATION', 'RESTORE', 'RESTRICT', 'RETURN', 'RETURNS',
  'REVERT', 'REVOKE', 'RIGHT', 'ROLLBACK', 'ROUND', 'ROW', 'ROWCOUNT', 'ROWS',
  'ROW_NUMBER', 'RTRIM', 'RULE', 'SAVE', 'SCHEMA', 'SELECT', 'SET', 'SMALLINT',
  'SOME', 'STATISTICS', 'STRING_AGG', 'SUBSTRING', 'SUM', 'TABLE', 'TABLESAMPLE',
  'TEXT', 'THEN', 'THROW', 'TIME', 'TINYINT', 'TO', 'TOP', 'TRAN',
  'TRANSACTION', 'TRIGGER', 'TRIM', 'TRUNCATE', 'TRY', 'TRY_CAST',
  'TRY_CONVERT', 'UNION', 'UNIQUE', 'UNPIVOT', 'UPDATE', 'UPDATETEXT', 'UPPER',
  'USE', 'USER', 'USING', 'VALUES', 'VARBINARY', 'VARCHAR', 'VARYING', 'VIEW',
  'WAITFOR', 'WHEN', 'WHERE', 'WHILE', 'WITH', 'WITHIN', 'XML', 'YEAR', 'MONTH',
  'DAY',
]);

function isWordStart(ch: string): boolean {
  return (
    (ch >= 'a' && ch <= 'z') ||
    (ch >= 'A' && ch <= 'Z') ||
    ch === '_'
  );
}

function isWordPart(ch: string): boolean {
  return isWordStart(ch) || (ch >= '0' && ch <= '9');
}

/**
 * Tokeniza código SQL preservando exatamente espaços, indentação e quebras de linha,
 * destacando palavras-chave, comentários (-- e /* ... *\/) e strings ('...' e N'...').
 */
export function tokenizeSql(sql: string): SqlToken[] {
  const normalizedSql = sql.replace(/\r\n/g, '\n');
  const tokens: SqlToken[] = [];
  const len = normalizedSql.length;
  let i = 0;

  const pushToken = (type: SqlTokenType, value: string) => {
    if (!value) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.type === type && type !== 'parameter') {
      prev.value += value;
    } else {
      tokens.push({ type, value });
    }
  };

  while (i < len) {
    const ch = normalizedSql[i];
    const next = i + 1 < len ? normalizedSql[i + 1] : '';

    // Comentário de linha: -- até o fim da linha
    if (ch === '-' && next === '-') {
      const start = i;
      i += 2;
      while (i < len && normalizedSql[i] !== '\n') {
        i += 1;
      }
      pushToken('comment', normalizedSql.slice(start, i));
      continue;
    }

    // Comentário de bloco: /* ... */ (pode atravessar múltiplas linhas)
    if (ch === '/' && next === '*') {
      const start = i;
      i += 2;
      while (i < len) {
        if (normalizedSql[i] === '*' && normalizedSql[i + 1] === '/') {
          i += 2;
          break;
        }
        i += 1;
      }
      pushToken('comment', normalizedSql.slice(start, i));
      continue;
    }

    // String Unicode SQL Server: N'...' ou n'...'
    if (
      (ch === 'N' || ch === 'n') &&
      next === "'" &&
      (i === 0 || !isWordPart(normalizedSql[i - 1]))
    ) {
      const start = i;
      i += 2;
      while (i < len) {
        if (normalizedSql[i] === "'") {
          if (normalizedSql[i + 1] === "'") {
            i += 2; // aspa simples escapada ''
            continue;
          }
          i += 1;
          break;
        }
        i += 1;
      }
      pushToken('string', normalizedSql.slice(start, i));
      continue;
    }

    // String SQL padrão: '...'
    if (ch === "'") {
      const start = i;
      i += 1;
      while (i < len) {
        if (normalizedSql[i] === "'") {
          if (normalizedSql[i + 1] === "'") {
            i += 2;
            continue;
          }
          i += 1;
          break;
        }
        i += 1;
      }
      pushToken('string', normalizedSql.slice(start, i));
      continue;
    }

    // Identificadores delimitados entre colchetes [Tabela] -> texto comum (ignora marcadores internos)
    if (ch === '[') {
      const start = i;
      i += 1;
      while (i < len && normalizedSql[i] !== ']' && normalizedSql[i] !== '\n') {
        i += 1;
      }
      if (i < len && normalizedSql[i] === ']') {
        i += 1;
      }
      pushToken('plain', normalizedSql.slice(start, i));
      continue;
    }

    // Identificadores delimitados entre aspas duplas "Coluna" -> texto comum (ignora marcadores internos)
    if (ch === '"') {
      const start = i;
      i += 1;
      while (i < len && normalizedSql[i] !== '\n') {
        if (normalizedSql[i] === '"') {
          if (normalizedSql[i + 1] === '"') {
            i += 2;
            continue;
          }
          i += 1;
          break;
        }
        i += 1;
      }
      pushToken('plain', normalizedSql.slice(start, i));
      continue;
    }

    // Marcador de parâmetro reutilizável: {{nome}} fora de strings, comentários e identificadores delimitados
    if (ch === '{' && next === '{') {
      const slice = normalizedSql.slice(i);
      const paramMatch = /^\{\{([a-zA-ZÀ-ÿ_][a-zA-ZÀ-ÿ0-9_]*)\}\}/.exec(slice);
      if (paramMatch) {
        pushToken('parameter', paramMatch[0]);
        i += paramMatch[0].length;
        continue;
      }
    }

    // Palavra / possível keyword
    if (isWordStart(ch)) {
      const start = i;
      i += 1;
      while (i < len && isWordPart(normalizedSql[i])) {
        i += 1;
      }
      const word = normalizedSql.slice(start, i);
      const prevChar = start > 0 ? normalizedSql[start - 1] : '';
      // Evita destacar nomes de colunas/tabelas após ponto ou variável @
      const isKeyword =
        prevChar !== '.' &&
        prevChar !== '@' &&
        SQL_KEYWORDS.has(word.toUpperCase());
      pushToken(isKeyword ? 'keyword' : 'plain', word);
      continue;
    }

    // Qualquer outro caractere
    pushToken('plain', ch);
    i += 1;
  }

  return tokens;
}

/**
 * Converte o SQL em linhas numeradas já tokenizadas para renderização,
 * mantendo destaque correto em comentários e strings multilinhas.
 */
export function highlightSqlLines(sql: string): SqlHighlightedLine[] {
  const tokens = tokenizeSql(sql);
  const lines: SqlHighlightedLine[] = [{ lineNumber: 1, tokens: [] }];

  for (const token of tokens) {
    if (!token.value.includes('\n')) {
      lines[lines.length - 1].tokens.push(token);
      continue;
    }

    const segments = token.value.split('\n');
    for (let s = 0; s < segments.length; s += 1) {
      if (s > 0) {
        lines.push({ lineNumber: lines.length + 1, tokens: [] });
      }
      if (segments[s].length > 0) {
        lines[lines.length - 1].tokens.push({
          type: token.type,
          value: segments[s],
        });
      }
    }
  }

  return lines;
}

export function isValidSqlParameterType(value: unknown): value is SqlParameterType {
  return value === 'integer' || value === 'competencia' || value === 'text';
}

export function sanitizeParameterTypes(raw: unknown): SqlParameterTypeMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const result: SqlParameterTypeMap = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof key === 'string' && key.trim() && isValidSqlParameterType(value)) {
      result[key] = value;
    }
  }
  return result;
}

export function getDefaultSqlParameterType(paramName: string): SqlParameterType {
  const normalized = normalizeForComparison(paramName);
  if (normalized === 'empresa' || normalized === 'cd_empresa') {
    return 'integer';
  }
  if (normalized === 'competencia') {
    return 'competencia';
  }
  return 'text';
}

/**
 * Extrai marcadores {{parametro}} usados como valores no SQL (fora de strings,
 * comentários e identificadores delimitados), na ordem de primeira aparição.
 */
export function extractSqlParameters(sql: string): SqlDetectedParameter[] {
  const tokens = tokenizeSql(sql);
  const byName = new Map<string, SqlDetectedParameter>();
  const ordered: SqlDetectedParameter[] = [];

  for (const token of tokens) {
    if (token.type !== 'parameter') continue;
    const name = token.value.slice(2, -2);
    const existing = byName.get(name);
    if (existing) {
      existing.occurrenceCount += 1;
    } else {
      const item: SqlDetectedParameter = {
        name,
        marker: token.value,
        occurrenceCount: 1,
      };
      byName.set(name, item);
      ordered.push(item);
    }
  }

  return ordered;
}

export function resolveSqlParameterTypes(
  parameters: readonly SqlDetectedParameter[],
  configured?: Readonly<SqlParameterTypeMap> | null
): SqlParameterTypeMap {
  const resolved: SqlParameterTypeMap = {};
  for (const param of parameters) {
    const saved = configured?.[param.name];
    resolved[param.name] = isValidSqlParameterType(saved)
      ? saved
      : getDefaultSqlParameterType(param.name);
  }
  return resolved;
}

export function validateAndFormatSqlParameter(
  rawValue: string,
  type: SqlParameterType
): SqlParameterValidation {
  if (type === 'integer') {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      return {
        valid: false,
        error: 'Preenchimento obrigatório.',
        formattedSql: null,
      };
    }
    if (!/^-?\d+$/.test(trimmed)) {
      return {
        valid: false,
        error: 'Informe um número inteiro válido (ex.: 28).',
        formattedSql: null,
      };
    }
    return {
      valid: true,
      error: null,
      formattedSql: trimmed,
    };
  }

  if (type === 'competencia') {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      return {
        valid: false,
        error: 'Preenchimento obrigatório.',
        formattedSql: null,
      };
    }
    if (!/^(0[1-9]|1[0-2])\/\d{4}$/.test(trimmed)) {
      return {
        valid: false,
        error:
          'Informe uma competência válida no formato MM/AAAA (mês 01 a 12, ex.: 08/2026).',
        formattedSql: null,
      };
    }
    return {
      valid: true,
      error: null,
      formattedSql: `'${trimmed}'`,
    };
  }

  // 'text': string SQL entre aspas simples com escape de aspas simples
  if (!rawValue.trim()) {
    return {
      valid: false,
      error: 'Preenchimento obrigatório.',
      formattedSql: null,
    };
  }

  const escaped = rawValue.replace(/'/g, "''");
  return {
    valid: true,
    error: null,
    formattedSql: `'${escaped}'`,
  };
}

/**
 * Avalia os parâmetros do modelo SQL e gera a prévia preenchida somente quando
 * todos os valores são válidos, preservando o SQL original intacto.
 */
export function evaluateSqlParameters(
  sqlTemplate: string,
  configuredTypes: Readonly<SqlParameterTypeMap> | null | undefined,
  values: Readonly<Record<string, string>>
): SqlParameterEvaluation {
  const parameters = extractSqlParameters(sqlTemplate);
  const resolvedTypes = resolveSqlParameterTypes(parameters, configuredTypes);
  const validations: Record<string, SqlParameterValidation> = {};

  if (parameters.length === 0) {
    return {
      parameters,
      resolvedTypes,
      validations,
      allValid: true,
      previewSql: sqlTemplate,
      filledSql: sqlTemplate,
    };
  }

  let allValid = true;
  const formattedByName: Record<string, string> = {};

  for (const param of parameters) {
    const rawValue = values[param.name] ?? '';
    const validation = validateAndFormatSqlParameter(
      rawValue,
      resolvedTypes[param.name]
    );
    validations[param.name] = validation;
    if (validation.valid && validation.formattedSql !== null) {
      formattedByName[param.name] = validation.formattedSql;
    } else {
      allValid = false;
    }
  }

  if (!allValid) {
    return {
      parameters,
      resolvedTypes,
      validations,
      allValid: false,
      previewSql: sqlTemplate,
      filledSql: null,
    };
  }

  // Substitui apenas os tokens do tipo 'parameter' (preservando strings, comentários e identificadores delimitados)
  const tokens = tokenizeSql(sqlTemplate);
  const filledSql = tokens
    .map((token) => {
      if (token.type !== 'parameter') return token.value;
      const name = token.value.slice(2, -2);
      return formattedByName[name] ?? token.value;
    })
    .join('');

  return {
    parameters,
    resolvedTypes,
    validations,
    allValid: true,
    previewSql: filledSql,
    filledSql,
  };
}

export function buildSqlLibrarySetupSql(): string {
  return `-- ============================================================================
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

drop policy if exists "sql_categories_select_authenticated" on public.sql_categories;
create policy "sql_categories_select_authenticated"
  on public.sql_categories for select to authenticated using (true);

drop policy if exists "sql_categories_insert_authenticated" on public.sql_categories;
create policy "sql_categories_insert_authenticated"
  on public.sql_categories for insert to authenticated with check (true);

drop policy if exists "sql_categories_update_authenticated" on public.sql_categories;
create policy "sql_categories_update_authenticated"
  on public.sql_categories for update to authenticated using (true) with check (true);

drop policy if exists "sql_categories_delete_authenticated" on public.sql_categories;
create policy "sql_categories_delete_authenticated"
  on public.sql_categories for delete to authenticated using (true);

drop policy if exists "sql_commands_select_authenticated" on public.sql_commands;
create policy "sql_commands_select_authenticated"
  on public.sql_commands for select to authenticated using (is_public = true or created_by = auth.uid());

drop policy if exists "sql_commands_insert_authenticated" on public.sql_commands;
create policy "sql_commands_insert_authenticated"
  on public.sql_commands for insert to authenticated with check (created_by = auth.uid() or created_by is null);

drop policy if exists "sql_commands_update_authenticated" on public.sql_commands;
create policy "sql_commands_update_authenticated"
  on public.sql_commands for update to authenticated using (is_public = true or created_by = auth.uid()) with check (is_public = true or created_by = auth.uid());

drop policy if exists "sql_commands_delete_authenticated" on public.sql_commands;
create policy "sql_commands_delete_authenticated"
  on public.sql_commands for delete to authenticated using (is_public = true or created_by = auth.uid());

drop policy if exists "sql_command_favorites_select_own" on public.sql_command_favorites;
create policy "sql_command_favorites_select_own"
  on public.sql_command_favorites for select to authenticated using (auth.uid() = user_id);

drop policy if exists "sql_command_favorites_insert_own" on public.sql_command_favorites;
create policy "sql_command_favorites_insert_own"
  on public.sql_command_favorites for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "sql_command_favorites_delete_own" on public.sql_command_favorites;
create policy "sql_command_favorites_delete_own"
  on public.sql_command_favorites for delete to authenticated using (auth.uid() = user_id);`;
}
