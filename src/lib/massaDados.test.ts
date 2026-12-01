import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateCPF,
  isValidCPF,
  generateCNPJ,
  isValidCNPJ,
  generatePIS,
  isValidPIS,
  generateBrazilianName,
  generateCompanyName,
} from './massaDados.ts';

describe('CPF, CNPJ and PIS generators', () => {
  it('generates 100 valid CPFs with check digits', () => {
    for (let i = 0; i < 100; i += 1) {
      const cpf = generateCPF(true);
      assert.match(cpf, /^\d{3}\.\d{3}\.\d{3}-\d{2}$/);
      assert.equal(isValidCPF(cpf), true);
    }
  });

  it('generates 100 valid CNPJs with check digits', () => {
    for (let i = 0; i < 100; i += 1) {
      const cnpj = generateCNPJ(true);
      assert.match(cnpj, /^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/);
      assert.equal(isValidCNPJ(cnpj), true);
    }
  });

  it('generates 100 valid PIS numbers with check digits', () => {
    for (let i = 0; i < 100; i += 1) {
      const pis = generatePIS(true);
      assert.match(pis, /^\d{3}\.\d{5}\.\d{2}-\d$/);
      assert.equal(isValidPIS(pis), true);
    }
  });
});

describe('Brazilian names and companies', () => {
  it('generates non-empty Brazilian person and company names', () => {
    assert.ok(generateBrazilianName('masculino').split(' ').length >= 3);
    assert.ok(generateBrazilianName('feminino').split(' ').length >= 3);
    assert.ok(generateBrazilianName('aleatorio').split(' ').length >= 3);
    assert.ok(generateCompanyName().length > 5);
  });
});
