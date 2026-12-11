import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  UNCATEGORIZED_LABEL,
  buildSqlLibrarySetupSql,
  evaluateSqlParameters,
  extractSqlParameters,
  filterAndSortSqlCommands,
  getDefaultSqlParameterType,
  getSqlEmptyStateKind,
  highlightSqlLines,
  normalizeForComparison,
  parseTagsInput,
  resolveCommandCategoryName,
  validateAndFormatSqlParameter,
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
    is_active: true,
    parameter_types: {},
    created_by: 'u-1',
    created_by_name: 'qa@empresa.com',
    updated_by_name: null,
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
    is_active: true,
    parameter_types: {},
    created_by: 'u-1',
    created_by_name: 'qa@empresa.com',
    updated_by_name: null,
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
    is_active: true,
    parameter_types: {},
    created_by: 'u-1',
    created_by_name: 'qa@empresa.com',
    updated_by_name: null,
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

    const withInactive: SqlCommandRecord[] = [
      ...sampleCommands,
      {
        id: 'cmd-inactive',
        name: 'Consulta legada descontinuada',
        category_id: 'cat-esocial',
        tags: ['Legado'],
        description: 'Não utilizada mais.',
        sql_code: 'SELECT 1;',
        is_public: true,
        is_active: false,
        parameter_types: {},
        created_by: 'u-1',
        created_by_name: 'qa@empresa.com',
        updated_by_name: null,
        created_at: '2026-12-01T07:00:00Z',
        updated_at: '2026-12-01T07:00:00Z',
      },
    ];

    // Comandos inativos não aparecem em "Todos os comandos" nem em categorias
    const activeAll = filterAndSortSqlCommands(withInactive, {
      search: '',
      filter: { type: 'all' },
      sort: 'recent',
      favoriteIds: favorites,
      categoryMap,
    });
    assert.equal(activeAll.some((c) => c.id === 'cmd-inactive'), false);

    // Comandos inativos aparecem exclusivamente no filtro "Inativos"
    const inactiveOnly = filterAndSortSqlCommands(withInactive, {
      search: '',
      filter: { type: 'inactive' },
      sort: 'recent',
      favoriteIds: favorites,
      categoryMap,
    });
    assert.deepEqual(inactiveOnly.map((c) => c.id), ['cmd-inactive']);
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
        filter: { type: 'inactive' },
      }),
      'inactive_empty'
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
  it('contains sql_categories, sql_commands, sql_command_favorites, is_public, parameter_types and on delete set null', () => {
    const sql = buildSqlLibrarySetupSql();
    assert.match(sql, /create table if not exists public\.sql_categories/i);
    assert.match(sql, /create table if not exists public\.sql_commands/i);
    assert.match(sql, /create table if not exists public\.sql_command_favorites/i);
    assert.match(sql, /is_public boolean not null default true/i);
    assert.match(sql, /parameter_types jsonb not null default '\{\}'::jsonb/i);
    assert.match(sql, /on delete set null/i);
  });
});

describe('Reusable SQL parameters', () => {
  it('detects markers in first-appearance order and ignores strings, comments, and delimited identifiers', () => {
    const sql = [
      '-- ignorar {{comentario_linha}}',
      '/* ignorar {{comentario_bloco}} */',
      "SELECT '{{em_string}}', N'{{em_nstring}}', [{{em_colchete}}], \"{{em_aspas}}\"",
      'FROM dbo.exemplo',
      'WHERE cd_empresa = {{empresa}}',
      '  AND competencia = {{competencia}}',
      '  AND filial = {{empresa}}',
      '  AND nome = {{nome}};',
    ].join('\n');

    const params = extractSqlParameters(sql);
    assert.deepEqual(
      params.map((p) => ({ name: p.name, count: p.occurrenceCount })),
      [
        { name: 'empresa', count: 2 },
        { name: 'competencia', count: 1 },
        { name: 'nome', count: 1 },
      ]
    );
  });

  it('infers default parameter types correctly', () => {
    assert.equal(getDefaultSqlParameterType('empresa'), 'integer');
    assert.equal(getDefaultSqlParameterType('cd_empresa'), 'integer');
    assert.equal(getDefaultSqlParameterType('competencia'), 'competencia');
    assert.equal(getDefaultSqlParameterType('nome'), 'text');
  });

  it('validates and formats integer, competencia (MM/AAAA), and Unicode text literals', () => {
    assert.deepEqual(validateAndFormatSqlParameter('28', 'integer'), {
      valid: true,
      error: null,
      formattedSql: '28',
    });
    assert.equal(validateAndFormatSqlParameter('28.5', 'integer').valid, false);
    assert.equal(validateAndFormatSqlParameter('28a', 'integer').valid, false);
    assert.equal(validateAndFormatSqlParameter('1+1', 'integer').valid, false);

    assert.deepEqual(validateAndFormatSqlParameter('08/2026', 'competencia'), {
      valid: true,
      error: null,
      formattedSql: "'08/2026'",
    });
    assert.equal(validateAndFormatSqlParameter('13/2026', 'competencia').valid, false);
    assert.equal(validateAndFormatSqlParameter('00/2026', 'competencia').valid, false);
    assert.equal(validateAndFormatSqlParameter('8/2026', 'competencia').valid, false);
    assert.equal(validateAndFormatSqlParameter('08/26', 'competencia').valid, false);

    assert.deepEqual(validateAndFormatSqlParameter("O'Brien", 'text'), {
      valid: true,
      error: null,
      formattedSql: "'O''Brien'",
    });
    assert.deepEqual(validateAndFormatSqlParameter('S-2299', 'text'), {
      valid: true,
      error: null,
      formattedSql: "'S-2299'",
    });
    assert.equal(validateAndFormatSqlParameter('   ', 'text').valid, false);
  });

  it('keeps template preview while invalid and fills all occurrences when valid without mutating ignored contexts', () => {
    const template = [
      'DECLARE @Empresa int = {{empresa}};',
      'DECLARE @Competencia char(7) = {{competencia}};',
      '',
      "SELECT cd_empresa, competencia, '{{empresa}}' AS literal_fixo -- {{competencia}}",
      'FROM dbo.exemplo_bases_inss',
      'WHERE cd_empresa = @Empresa',
      '  AND cd_matriz = {{empresa}}',
      '  AND competencia = @Competencia;',
    ].join('\n');

    const incomplete = evaluateSqlParameters(template, undefined, {
      empresa: '28',
      competencia: '',
    });
    assert.equal(incomplete.allValid, false);
    assert.equal(incomplete.filledSql, null);
    assert.equal(incomplete.previewSql, template);

    const complete = evaluateSqlParameters(template, undefined, {
      empresa: '28',
      competencia: '08/2026',
    });
    assert.equal(complete.allValid, true);
    assert.ok(complete.filledSql !== null);
    assert.match(complete.filledSql!, /DECLARE @Empresa int = 28;/);
    assert.match(complete.filledSql!, /DECLARE @Competencia char\(7\) = '08\/2026';/);
    assert.match(complete.filledSql!, /AND cd_matriz = 28/);
    // Ignored contexts remain untouched
    assert.match(complete.filledSql!, /'\{\{empresa\}\}' AS literal_fixo -- \{\{competencia\}\}/);
  });
});
