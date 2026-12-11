import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  UNCATEGORIZED_LABEL,
  buildSqlLibrarySetupSql,
  filterAndSortSqlCommands,
  getSqlEmptyStateKind,
  highlightSqlLines,
  normalizeForComparison,
  parseTagsInput,
  resolveCommandCategoryName,
  validateCategoryName,
  type SqlCategoryRecord,
  type SqlCommandRecord,
} from './sqlLibrary.ts';

const sampleCategories: SqlCategoryRecord[] = [
  {
    id: 'cat-diag',
    name: 'Diagnóstico',
    normalized_name: 'diagnostico',
    created_by: 'u-1',
    created_at: '2026-12-10T10:00:00Z',
    updated_at: '2026-12-10T10:00:00Z',
  },
  {
    id: 'cat-esocial',
    name: 'eSocial',
    normalized_name: 'esocial',
    created_by: 'u-1',
    created_at: '2026-12-10T10:00:00Z',
    updated_at: '2026-12-10T10:00:00Z',
  },
];

const sampleCommands: SqlCommandRecord[] = [
  {
    id: 'cmd-1',
    name: 'Consultar eventos S-1200 pendentes',
    category_id: 'cat-esocial',
    tags: ['S-1200', 'Remuneração', 'eSocial'],
    description: 'Verifica eventos de remuneração aguardando retorno da fila.',
    sql_code: "SELECT TOP 50 *\nFROM dbo.ESocialEventos\nWHERE Tipo = 'S-1200'",
    is_public: true,
    created_by: 'u-1',
    created_at: '2026-12-10T09:00:00Z',
    updated_at: '2026-12-11T09:00:00Z',
  },
  {
    id: 'cmd-2',
    name: 'Analisar divergência de INSS',
    category_id: 'cat-diag',
    tags: ['INSS', 'Folha'],
    description: 'Compara base previdenciária calculada com a rubrica.',
    sql_code: 'SELECT FuncionarioId, BaseINSS\nFROM dbo.FolhaCalculo -- conferência',
    is_public: false,
    created_by: 'u-1',
    created_at: '2026-12-10T08:00:00Z',
    updated_at: '2026-12-11T10:30:00Z',
  },
  {
    id: 'cmd-3',
    name: 'Listar tabelas temporárias',
    category_id: null,
    tags: ['TempDB'],
    description: 'Consulta rápida sem categoria definida.',
    sql_code: 'SELECT name FROM tempdb.sys.tables;',
    is_public: true,
    created_by: 'u-1',
    created_at: '2026-12-10T07:00:00Z',
    updated_at: '2026-12-10T12:00:00Z',
  },
];

describe('Category validation rules', () => {
  it('trims whitespace and blocks empty or reserved system name', () => {
    const empty = validateCategoryName('   ', sampleCategories);
    assert.equal(empty.valid, false);

    const reserved = validateCategoryName('  sem categoria ', sampleCategories);
    assert.equal(reserved.valid, false);

    const valid = validateCategoryName('  Folha de Pagamento  ', sampleCategories);
    assert.equal(valid.valid, true);
    assert.equal(valid.trimmedName, 'Folha de Pagamento');
    assert.equal(valid.normalizedName, 'folha de pagamento');
  });

  it('blocks duplicate names ignoring case and accents', () => {
    const dup = validateCategoryName('diagnostico', sampleCategories);
    assert.equal(dup.valid, false);
    assert.match(dup.error ?? '', /Diagnóstico/);

    const dupUpper = validateCategoryName('ESOCIAL', sampleCategories);
    assert.equal(dupUpper.valid, false);
  });

  it('allows fixing accent/capitalization of the same category while blocking collision with another', () => {
    const fixOwnAccent = validateCategoryName(
      'DIAGNÓSTICO',
      sampleCategories,
      'cat-diag'
    );
    assert.equal(fixOwnAccent.valid, true);
    assert.equal(fixOwnAccent.trimmedName, 'DIAGNÓSTICO');

    const collideOther = validateCategoryName(
      'eSocial',
      sampleCategories,
      'cat-diag'
    );
    assert.equal(collideOther.valid, false);
  });
});

describe('Tags parsing and normalization', () => {
  it('splits comma-separated tags, trims, and deduplicates ignoring case/accents', () => {
    const tags = parseTagsInput(' eSocial, S-1200, esocial , , Remuneração, remuneracao ');
    assert.deepEqual(tags, ['eSocial', 'S-1200', 'Remuneração']);
    assert.equal(normalizeForComparison('  Diagnóstico '), 'diagnostico');
  });
});

describe('Filtering, searching, sorting, and empty states', () => {
  const categoryMap = new Map(sampleCategories.map((c) => [c.id, c]));

  it('searches across name, description, category, tags, and SQL ignoring case and accents', () => {
    // By description (accentless)
    const byDesc = filterAndSortSqlCommands(sampleCommands, {
      search: 'previdenciaria',
      filter: { type: 'all' },
      sort: 'recent',
      favoriteIds: new Set(),
      categoryMap,
    });
    assert.deepEqual(byDesc.map((c) => c.id), ['cmd-2']);

    // By tag (accentless)
    const byTag = filterAndSortSqlCommands(sampleCommands, {
      search: 'remuneracao',
      filter: { type: 'all' },
      sort: 'recent',
      favoriteIds: new Set(),
      categoryMap,
    });
    assert.deepEqual(byTag.map((c) => c.id), ['cmd-1']);

    // By SQL content
    const bySql = filterAndSortSqlCommands(sampleCommands, {
      search: 'tempdb.sys.tables',
      filter: { type: 'all' },
      sort: 'recent',
      favoriteIds: new Set(),
      categoryMap,
    });
    assert.deepEqual(bySql.map((c) => c.id), ['cmd-3']);
    assert.equal(resolveCommandCategoryName(bySql[0], categoryMap), UNCATEGORIZED_LABEL);
  });

  it('combines search with favorites and category filters and supports both sort orders', () => {
    const favorites = new Set(['cmd-1', 'cmd-2']);

    const recentAll = filterAndSortSqlCommands(sampleCommands, {
      search: '',
      filter: { type: 'all' },
      sort: 'recent',
      favoriteIds: favorites,
      categoryMap,
    });
    assert.deepEqual(recentAll.map((c) => c.id), ['cmd-2', 'cmd-1', 'cmd-3']);

    const nameAscAll = filterAndSortSqlCommands(sampleCommands, {
      search: '',
      filter: { type: 'all' },
      sort: 'name_asc',
      favoriteIds: favorites,
      categoryMap,
    });
    assert.deepEqual(nameAscAll.map((c) => c.id), ['cmd-2', 'cmd-1', 'cmd-3']);

    const favWithSearch = filterAndSortSqlCommands(sampleCommands, {
      search: 'S-1200',
      filter: { type: 'favorites' },
      sort: 'recent',
      favoriteIds: favorites,
      categoryMap,
    });
    assert.deepEqual(favWithSearch.map((c) => c.id), ['cmd-1']);

    const uncategorized = filterAndSortSqlCommands(sampleCommands, {
      search: '',
      filter: { type: 'uncategorized' },
      sort: 'recent',
      favoriteIds: favorites,
      categoryMap,
    });
    assert.deepEqual(uncategorized.map((c) => c.id), ['cmd-3']);

    const privateOnly = filterAndSortSqlCommands(sampleCommands, {
      search: '',
      filter: { type: 'private' },
      sort: 'recent',
      favoriteIds: favorites,
      categoryMap,
    });
    assert.deepEqual(privateOnly.map((c) => c.id), ['cmd-2']);
  });

  it('classifies empty states accurately', () => {
    assert.equal(
      getSqlEmptyStateKind({
        totalCommands: 0,
        filteredCount: 0,
        search: '',
        filter: { type: 'all' },
      }),
      'library_empty'
    );
    assert.equal(
      getSqlEmptyStateKind({
        totalCommands: 3,
        filteredCount: 0,
        search: 'xyz',
        filter: { type: 'all' },
      }),
      'search_empty'
    );
    assert.equal(
      getSqlEmptyStateKind({
        totalCommands: 3,
        filteredCount: 0,
        search: '',
        filter: { type: 'favorites' },
      }),
      'favorites_empty'
    );
    assert.equal(
      getSqlEmptyStateKind({
        totalCommands: 3,
        filteredCount: 0,
        search: '',
        filter: { type: 'private' },
      }),
      'private_empty'
    );
    assert.equal(
      getSqlEmptyStateKind({
        totalCommands: 3,
        filteredCount: 0,
        search: '',
        filter: { type: 'category', categoryId: 'cat-empty' },
      }),
      'category_empty'
    );
  });
});

describe('SQL syntax highlighter', () => {
  it('highlights keywords, line comments, multiline block comments, and strings while preserving indentation', () => {
    const sql = [
      '/* Bloco linha 1',
      '   Bloco linha 2 */',
      'SELECT TOP 10',
      "    Nome, N'O''Brien' AS Exemplo -- comentário",
      'FROM dbo.Funcionarios;',
    ].join('\n');

    const lines = highlightSqlLines(sql);
    assert.equal(lines.length, 5);
    assert.equal(lines[0].lineNumber, 1);
    assert.equal(lines[0].tokens[0].type, 'comment');
    assert.equal(lines[1].tokens[0].type, 'comment');

    // Line 3: SELECT (keyword), space (plain), TOP (keyword), ...
    assert.equal(lines[2].tokens[0].type, 'keyword');
    assert.equal(lines[2].tokens[0].value, 'SELECT');

    // Line 4: preserves 4-space indentation, highlights string N'O''Brien' and comment
    assert.equal(lines[3].tokens[0].value.startsWith('    '), true);
    assert.ok(
      lines[3].tokens.some(
        (t) => t.type === 'string' && t.value === "N'O''Brien'"
      )
    );
    assert.ok(
      lines[3].tokens.some(
        (t) => t.type === 'comment' && t.value === '-- comentário'
      )
    );

    // Reconstructed text matches original SQL exactly
    const reconstructed = lines
      .map((line) => line.tokens.map((t) => t.value).join(''))
      .join('\n');
    assert.equal(reconstructed, sql);
  });
});

describe('Setup SQL builder', () => {
  it('contains sql_categories, sql_commands, sql_command_favorites, is_public and on delete set null', () => {
    const sql = buildSqlLibrarySetupSql();
    assert.match(sql, /create table if not exists public\.sql_categories/i);
    assert.match(sql, /create table if not exists public\.sql_commands/i);
    assert.match(sql, /create table if not exists public\.sql_command_favorites/i);
    assert.match(sql, /is_public boolean not null default true/i);
    assert.match(sql, /on delete set null/i);
  });
});
