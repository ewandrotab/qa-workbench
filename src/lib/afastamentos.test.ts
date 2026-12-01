import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseDateUTC,
  calcularAfastamentos,
  SAMPLE_AFASTAMENTOS,
} from './afastamentos.ts';

describe('parseDateUTC', () => {
  it('parses valid YYYY-MM-DD dates in UTC', () => {
    const ms = parseDateUTC('2024-02-29');
    assert.ok(ms !== null);
    const d = new Date(ms);
    assert.equal(d.getUTCFullYear(), 2024);
    assert.equal(d.getUTCMonth(), 1);
    assert.equal(d.getUTCDate(), 29);
  });

  it('rejects invalid calendar dates like non-leap Feb 29', () => {
    assert.equal(parseDateUTC('2025-02-29'), null);
    assert.equal(parseDateUTC('2025-13-01'), null);
    assert.equal(parseDateUTC('invalid'), null);
  });
});

describe('calcularAfastamentos', () => {
  it('calculates the 3 sample periods accurately (leap year, year-end, regular = 55 days)', () => {
    const inputs = SAMPLE_AFASTAMENTOS.map((s, i) => ({
      id: String(i + 1),
      ...s,
    }));

    const { result, errors } = calcularAfastamentos(inputs);
    assert.equal(errors.length, 0);
    assert.ok(result !== null);

    assert.equal(result.periodos.length, 3);
    assert.equal(result.periodos[0].dias, 19);
    assert.equal(result.periodos[0].inicioFormatado, '15/02/2024');
    assert.equal(result.periodos[0].retornoFormatado, '05/03/2024');

    assert.equal(result.periodos[1].dias, 21);
    assert.equal(result.periodos[2].dias, 15);
    assert.equal(result.totalDias, 55);

    // Competências em ordem cronológica
    assert.deepEqual(
      result.competencias.map((c) => [c.competencia, c.dias]),
      [
        ['02/2024', 15],
        ['03/2024', 4],
        ['12/2025', 12],
        ['01/2026', 9],
        ['04/2026', 15],
      ]
    );

    const sumComp = result.competencias.reduce((acc, c) => acc + c.dias, 0);
    assert.equal(sumComp, result.totalDias);
  });

  it('returns 0 days when inicio equals retorno and omits from competencias', () => {
    const { result, errors } = calcularAfastamentos([
      { id: '1', inicio: '2026-05-10', retorno: '2026-05-10' },
    ]);

    assert.equal(errors.length, 0);
    assert.ok(result !== null);
    assert.equal(result.periodos[0].dias, 0);
    assert.equal(result.totalDias, 0);
    assert.equal(result.competencias.length, 0);
  });

  it('keeps overlapping periods separate and sums them accurately', () => {
    const { result, errors } = calcularAfastamentos([
      { id: '1', inicio: '2026-03-01', retorno: '2026-03-11' }, // 10 dias
      { id: '2', inicio: '2026-03-05', retorno: '2026-03-15' }, // 10 dias
    ]);

    assert.equal(errors.length, 0);
    assert.ok(result !== null);
    assert.equal(result.totalDias, 20);
    assert.deepEqual(
      result.competencias.map((c) => [c.competencia, c.dias]),
      [['03/2026', 20]]
    );
  });

  it('validates missing dates and retorno before inicio', () => {
    const { result, errors } = calcularAfastamentos([
      { id: '1', inicio: '', retorno: '2026-03-10' },
      { id: '2', inicio: '2026-03-15', retorno: '2026-03-10' },
    ]);

    assert.equal(result, null);
    assert.equal(errors.length, 2);
    assert.equal(errors[0].periodoNumero, 1);
    assert.equal(errors[1].periodoNumero, 2);
  });
});
