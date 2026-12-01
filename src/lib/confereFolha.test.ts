import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  EVENTOS_FOLHA,
  getEventoByCodigo,
  parseCurrencyToCents,
  roundHalfAwayFromZero,
  formatCentsBRL,
  calcularEventoFolha,
} from './confereFolha.ts';

describe('EVENTOS_FOLHA ordering', () => {
  it('orders all 7 events strictly by numeric code ascending', () => {
    assert.deepEqual(
      EVENTOS_FOLHA.map((e) => e.codigo),
      [152, 99185, 99186, 99187, 99188, 99189, 99192]
    );
  });
});

describe('BigInt currency parsing and half-away-from-zero rounding', () => {
  it('parses Brazilian currency strings with or without R$', () => {
    assert.equal(parseCurrencyToCents('4.200,00'), 420000n);
    assert.equal(parseCurrencyToCents('R$ 4.200,00'), 420000n);
    assert.equal(parseCurrencyToCents('4200,00'), 420000n);
    assert.equal(parseCurrencyToCents('0,00'), 0n);
    assert.equal(parseCurrencyToCents('-10,00'), null);
  });

  it('applies half-away-from-zero rounding on exact fractions', () => {
    assert.equal(roundHalfAwayFromZero(5n, 2n), 3n);
    assert.equal(roundHalfAwayFromZero(-5n, 2n), -3n);
    assert.equal(roundHalfAwayFromZero(415625n, 10n), 41563n);
  });

  it('formats cents as Brazilian currency', () => {
    assert.equal(formatCentsBRL(65000n), 'R$ 650,00');
    assert.equal(formatCentsBRL(132000n), 'R$ 1.320,00');
    assert.equal(formatCentsBRL(-5000n), '-R$ 50,00');
  });
});

describe('calcularEventoFolha official examples', () => {
  it('152 — 13 Sal. Proporcional = R$ 650,00', () => {
    const ev = getEventoByCodigo(152)!;
    const { result, errors } = calcularEventoFolha(ev, ev.exemplo);
    assert.equal(errors.length, 0);
    assert.equal(result?.resultadoFormatado, 'R$ 650,00');
    assert.equal(result?.negativo, false);
  });

  it('152 flags negative result when deduction exceeds proportional value', () => {
    const ev = getEventoByCodigo(152)!;
    const { result, errors } = calcularEventoFolha(ev, {
      salarioBase: '1.200,00',
      avos: '2',
      mesesAfastado: '0',
      valor99189: '500,00',
    });
    assert.equal(errors.length, 0);
    assert.equal(result?.resultadoFormatado, '-R$ 300,00');
    assert.equal(result?.negativo, true);
  });

  it('99185 — Salário Paternidade = R$ 1.320,00', () => {
    const ev = getEventoByCodigo(99185)!;
    const { result, errors } = calcularEventoFolha(ev, ev.exemplo);
    assert.equal(errors.length, 0);
    assert.equal(result?.resultadoFormatado, 'R$ 1.320,00');
  });

  it('99186 — 13º/ Médias Sal. Paternidade = R$ 70,83', () => {
    const ev = getEventoByCodigo(99186)!;
    const { result, errors } = calcularEventoFolha(ev, ev.exemplo);
    assert.equal(errors.length, 0);
    assert.equal(result?.resultadoFormatado, 'R$ 70,83');
  });

  it('99187 — 13º/ Médias Sal.Pater. Resc. = R$ 146,62', () => {
    const ev = getEventoByCodigo(99187)!;
    const { result, errors } = calcularEventoFolha(ev, ev.exemplo);
    assert.equal(errors.length, 0);
    assert.equal(result?.resultadoFormatado, 'R$ 146,62');
  });

  it('99188 — Sal. Paternidade Pago pelo INSS = R$ 415,63', () => {
    const ev = getEventoByCodigo(99188)!;
    const { result, errors } = calcularEventoFolha(ev, ev.exemplo);
    assert.equal(errors.length, 0);
    assert.equal(result?.resultadoFormatado, 'R$ 415,63');
  });

  it('99192 — Sal. Paternidade – Emp. Cidada = R$ 1.645,01', () => {
    const ev = getEventoByCodigo(99192)!;
    const { result, errors } = calcularEventoFolha(ev, ev.exemplo);
    assert.equal(errors.length, 0);
    assert.equal(result?.resultadoFormatado, 'R$ 1.645,01');
  });

  it('validates logical constraints across events', () => {
    const ev152 = getEventoByCodigo(152)!;
    const r152 = calcularEventoFolha(ev152, {
      salarioBase: '4.200,00',
      avos: '3',
      mesesAfastado: '5',
      valor99189: '0,00',
    });
    assert.ok(r152.errors.length > 0);

    const ev99185 = getEventoByCodigo(99185)!;
    const r99185 = calcularEventoFolha(ev99185, {
      salarioBase: '4.950,00',
      medias: '0,00',
      diasMes: '30',
      diasAfastamento: '31',
    });
    assert.ok(r99185.errors.length > 0);
  });
});
