import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseBrazilianNumber,
  processReconciliation,
  formatVariacaoBRL,
  countNonEmptyLines,
  SAMPLE_ANTES,
  SAMPLE_DEPOIS,
} from './reconciliation.ts';

describe('parseBrazilianNumber', () => {
  it('parses Brazilian currency format with thousand separators and comma decimals', () => {
    assert.equal(parseBrazilianNumber('1.500,50'), 1500.5);
    assert.equal(parseBrazilianNumber('1.234.567,89'), 1234567.89);
    assert.equal(parseBrazilianNumber('85,25'), 85.25);
    assert.equal(parseBrazilianNumber('0,00'), 0);
    assert.equal(parseBrazilianNumber('-12,34'), -12.34);
    assert.equal(parseBrazilianNumber('1.500'), 1500);
  });

  it('rejects invalid numeric strings', () => {
    assert.equal(parseBrazilianNumber(''), null);
    assert.equal(parseBrazilianNumber('abc'), null);
    assert.equal(parseBrazilianNumber('12,34,56'), null);
  });
});

describe('processReconciliation', () => {
  it('applies automatic inheritance when employee is absent in Depois', () => {
    const antes = '1005 | 980,00 | 78,40 | 55,53';
    const depois = '';

    const result = processReconciliation(antes, depois);
    assert.equal(result.errors.length, 0);
    assert.equal(result.rows.length, 1);

    const row = result.rows[0];
    assert.equal(row.codigo, '1005');
    assert.equal(row.fpasAntes, 980);
    assert.equal(row.fpasDepois, 980);
    assert.equal(row.variacaoFpas, 0);
    assert.equal(row.status, 'Inalterado');
    assert.equal(row.herdado, true);
  });

  it('marks identical rows present in both Antes and Depois as Igual', () => {
    const antes = '1002 | 2.340,10 | 187,20 | 132,60';
    const depois = '1002 | 2.340,10 | 187,20 | 132,60';

    const result = processReconciliation(antes, depois);
    assert.equal(result.rows[0].status, 'Igual');
    assert.equal(result.rows[0].herdado, false);
  });

  it('detects centavo differences and marks as Alterado', () => {
    const antes = '1001 | 1.500,50 | 120,00 | 85,25';
    const depois = '1001 | 1.500,52 | 120,00 | 85,24';

    const result = processReconciliation(antes, depois);
    assert.equal(result.rows[0].status, 'Alterado');
    assert.ok(Math.abs(result.rows[0].variacaoFpas - 0.02) < 1e-9);
    assert.ok(Math.abs(result.rows[0].variacaoRat) < 0.005);
    assert.ok(Math.abs(result.rows[0].variacaoTerceiros - -0.01) < 1e-9);
  });

  it('unifies and sorts employee codes numerically/alphabetically ascending', () => {
    const antes = `10 | 100,00 | 10,00 | 5,00
2 | 100,00 | 10,00 | 5,00
A2 | 100,00 | 10,00 | 5,00`;
    const depois = `A1 | 100,00 | 10,00 | 5,00
2 | 100,00 | 10,00 | 5,00`;

    const result = processReconciliation(antes, depois);
    assert.deepEqual(
      result.rows.map((r) => r.codigo),
      ['2', '10', 'A1', 'A2']
    );
  });

  it('reports formatting errors with exact line details', () => {
    const antes = `1001 | 100,00 | 10,00
 | 100,00 | 10,00 | 5,00`;
    const depois = '1002 | abc | 10,00 | 5,00';

    const result = processReconciliation(antes, depois);
    assert.equal(result.errors.length, 3);
    assert.equal(result.errors[0].cenario, 'ANTES');
    assert.equal(result.errors[0].linhaNumero, 1);
    assert.equal(result.errors[1].cenario, 'ANTES');
    assert.equal(result.errors[1].linhaNumero, 2);
    assert.equal(result.errors[2].cenario, 'DEPOIS');
    assert.equal(result.errors[2].linhaNumero, 1);
  });

  it('processes sample data with expected counts and totals', () => {
    const result = processReconciliation(SAMPLE_ANTES, SAMPLE_DEPOIS);
    assert.equal(result.errors.length, 0);
    assert.equal(result.counts.total, 5);
    assert.equal(result.counts.alterados, 2);
    assert.equal(result.counts.semAlteracao, 3);
    assert.equal(countNonEmptyLines(SAMPLE_ANTES), 5);
    assert.equal(countNonEmptyLines(SAMPLE_DEPOIS), 4);
  });
});

describe('formatVariacaoBRL', () => {
  it('formats zero threshold, positive, and negative variations', () => {
    const zero = formatVariacaoBRL(0.004);
    assert.equal(zero.tone, 'zero');
    assert.match(zero.text, /0,00/);

    const pos = formatVariacaoBRL(0.05);
    assert.equal(pos.tone, 'positive');
    assert.ok(pos.text.startsWith('+'));

    const neg = formatVariacaoBRL(-0.05);
    assert.equal(neg.tone, 'negative');
    assert.ok(neg.text.startsWith('-'));
  });
});
