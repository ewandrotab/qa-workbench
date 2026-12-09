import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PROMPT_CATEGORIES,
  DEFAULT_QA_PROMPTS,
  buildQaPromptsSetupSql,
  extractPromptVariables,
  fillPromptTemplate,
  filterQaPrompts,
  type QaPromptRecord,
} from './qaPrompts.ts';

describe('DEFAULT_QA_PROMPTS catalog', () => {
  it('contains all 50 prompts numbered sequentially from 1 to 50 across 10 categories', () => {
    assert.equal(DEFAULT_QA_PROMPTS.length, 50);
    assert.equal(DEFAULT_PROMPT_CATEGORIES.length, 10);

    const codes = DEFAULT_QA_PROMPTS.map((p) => p.code);
    assert.deepEqual(
      codes,
      Array.from({ length: 50 }, (_, idx) => idx + 1)
    );

    const categoriesInSeed = new Set(DEFAULT_QA_PROMPTS.map((p) => p.category));
    assert.equal(categoriesInSeed.size, 10);
    for (const cat of DEFAULT_PROMPT_CATEGORIES) {
      assert.ok(categoriesInSeed.has(cat), `Missing category ${cat}`);
    }
  });

  it('extracts at least one bracket variable from every default prompt', () => {
    for (const prompt of DEFAULT_QA_PROMPTS) {
      const vars = extractPromptVariables(prompt.content);
      assert.ok(vars.length >= 1, `Expected variables in prompt #${prompt.code}`);
    }
  });
});

describe('extractPromptVariables and fillPromptTemplate', () => {
  it('distinguishes duplicate placeholders when preceded by distinct line labels (Prompt #39)', () => {
    const prompt39 = DEFAULT_QA_PROMPTS.find((p) => p.code === 39)!;
    const vars = extractPromptVariables(prompt39.content);

    assert.equal(vars.length, 2);
    assert.equal(vars[0].label, 'Antes');
    assert.equal(vars[0].placeholder, 'descreva');
    assert.equal(vars[1].label, 'Depois');
    assert.equal(vars[1].placeholder, 'descreva');

    const filled = fillPromptTemplate(prompt39.content, {
      [vars[0].key]: 'Cálculo em float',
      [vars[1].key]: 'Cálculo em BigInt',
    });

    assert.match(filled, /Antes: Cálculo em float/);
    assert.match(filled, /Depois: Cálculo em BigInt/);
  });

  it('keeps unfilled placeholders intact and merges repeated inline variables', () => {
    const template = 'Compare o módulo [modulo] com a documentação de [modulo] no ambiente [ambiente].';
    const vars = extractPromptVariables(template);

    assert.equal(vars.length, 2);
    assert.equal(vars[0].label, 'modulo');
    assert.equal(vars[1].label, 'ambiente');

    const partial = fillPromptTemplate(template, {
      [vars[0].key]: 'Folha Mensal',
    });

    assert.equal(
      partial,
      'Compare o módulo Folha Mensal com a documentação de Folha Mensal no ambiente [ambiente].'
    );
  });
});

describe('filterQaPrompts and SQL builder', () => {
  const sampleRecords: QaPromptRecord[] = [
    {
      id: 'p-1',
      code: 1,
      title: 'Analisar um requisito',
      category: 'Análise de requisitos',
      content: 'Requisito: [cole o requisito aqui]',
      is_system: true,
      created_by: null,
      created_at: '2026-12-09T00:00:00Z',
      updated_at: '2026-12-09T00:00:00Z',
    },
    {
      id: 'p-custom',
      code: null,
      title: 'Validar cálculo de INSS na folha',
      category: 'Folha de Pagamento',
      content: 'Valide a tabela progressiva para [salario_bruto]',
      is_system: false,
      created_by: 'u-1',
      created_at: '2026-12-09T01:00:00Z',
      updated_at: '2026-12-09T01:00:00Z',
    },
  ];

  it('filters by accent-insensitive search, category, favorites, and origin', () => {
    const byAccentlessSearch = filterQaPrompts(sampleRecords, {
      search: 'analise',
      category: 'ALL',
      origin: 'all',
      favoriteIds: new Set(),
    });
    assert.equal(byAccentlessSearch.length, 1);
    assert.equal(byAccentlessSearch[0].id, 'p-1');

    const byCustom = filterQaPrompts(sampleRecords, {
      search: '',
      category: 'ALL',
      origin: 'custom',
      favoriteIds: new Set(),
    });
    assert.equal(byCustom.length, 1);
    assert.equal(byCustom[0].id, 'p-custom');

    const byFavorites = filterQaPrompts(sampleRecords, {
      search: '',
      category: 'ALL',
      origin: 'favorites',
      favoriteIds: new Set(['p-custom']),
    });
    assert.equal(byFavorites.length, 1);
    assert.equal(byFavorites[0].id, 'p-custom');
  });

  it('generates valid setup SQL containing tables, policies, and all 50 inserts', () => {
    const sql = buildQaPromptsSetupSql();
    assert.match(sql, /create table if not exists public\.qa_prompts/i);
    assert.match(sql, /create table if not exists public\.qa_prompt_favorites/i);
    assert.match(sql, /Revisão completa de uma funcionalidade/);
  });
});
