export type ReconciliationStatus = 'Alterado' | 'Inalterado' | 'Igual';

export interface EmployeeAmounts {
  fpas: number;
  rat: number;
  terceiros: number;
}

export interface ReconciliationRow {
  codigo: string;
  fpasAntes: number;
  fpasDepois: number;
  variacaoFpas: number;
  ratAntes: number;
  ratDepois: number;
  variacaoRat: number;
  terceirosAntes: number;
  terceirosDepois: number;
  variacaoTerceiros: number;
  status: ReconciliationStatus;
  herdado: boolean;
}

export interface CategoryTotal {
  antes: number;
  depois: number;
  variacao: number;
}

export interface ReconciliationSummary {
  fpas: CategoryTotal;
  rat: CategoryTotal;
  terceiros: CategoryTotal;
}

export interface ParseErrorItem {
  cenario: 'ANTES' | 'DEPOIS';
  linhaNumero: number;
  conteudo: string;
  motivo: string;
}

export interface ReconciliationResult {
  rows: ReconciliationRow[];
  summary: ReconciliationSummary;
  errors: ParseErrorItem[];
  counts: {
    total: number;
    alterados: number;
    semAlteracao: number;
  };
}

export const ZERO_THRESHOLD = 0.005;

export function countNonEmptyLines(text: string): number {
  if (!text.trim()) return 0;
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0).length;
}

export function parseBrazilianNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(/^R\$\s*/i, '').trim();
  if (!cleaned) return null;

  // Allow digits, dots, commas, and optional leading minus sign
  if (!/^-?[\d.,]+$/.test(cleaned)) {
    return null;
  }

  let normalized: string;
  if (cleaned.includes(',')) {
    // Brazilian format: dots are thousand separators, comma is decimal separator
    const parts = cleaned.split(',');
    if (parts.length !== 2 || parts[1].length === 0 || parts[1].includes('.')) {
      return null;
    }
    const integerPart = parts[0].replace(/\./g, '');
    if (!/^-?\d+$/.test(integerPart)) {
      return null;
    }
    normalized = `${integerPart}.${parts[1]}`;
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    // Thousand-separated integer without decimals (e.g. 1.500 or 1.234.567)
    normalized = cleaned.replace(/\./g, '');
  } else {
    // Plain integer or dot-decimal number
    const dotParts = cleaned.split('.');
    if (dotParts.length > 2) {
      return null;
    }
    normalized = cleaned;
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseScenarioInput(
  text: string,
  cenario: 'ANTES' | 'DEPOIS'
): { map: Map<string, EmployeeAmounts>; errors: ParseErrorItem[] } {
  const map = new Map<string, EmployeeAmounts>();
  const errors: ParseErrorItem[] = [];

  const lines = text.split(/\r?\n/);

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    const linhaNumero = index + 1;
    const cols = rawLine.split('|');

    if (cols.length !== 4) {
      errors.push({
        cenario,
        linhaNumero,
        conteudo: trimmed,
        motivo: `Esperado 4 colunas separadas por "|", encontrado ${cols.length}.`,
      });
      return;
    }

    const codigo = cols[0].trim();
    if (!codigo) {
      errors.push({
        cenario,
        linhaNumero,
        conteudo: trimmed,
        motivo: 'Código do funcionário está vazio.',
      });
      return;
    }

    const fpas = parseBrazilianNumber(cols[1]);
    const rat = parseBrazilianNumber(cols[2]);
    const terceiros = parseBrazilianNumber(cols[3]);

    if (fpas === null || rat === null || terceiros === null) {
      const invalidCols: string[] = [];
      if (fpas === null) invalidCols.push('FPAS');
      if (rat === null) invalidCols.push('RAT');
      if (terceiros === null) invalidCols.push('Terceiros');

      errors.push({
        cenario,
        linhaNumero,
        conteudo: trimmed,
        motivo: `Valor numérico inválido em: ${invalidCols.join(', ')}.`,
      });
      return;
    }

    const existing = map.get(codigo);
    if (existing) {
      map.set(codigo, {
        fpas: existing.fpas + fpas,
        rat: existing.rat + rat,
        terceiros: existing.terceiros + terceiros,
      });
    } else {
      map.set(codigo, { fpas, rat, terceiros });
    }
  });

  return { map, errors };
}

export function processReconciliation(
  antesText: string,
  depoisText: string
): ReconciliationResult {
  const antesParsed = parseScenarioInput(antesText, 'ANTES');
  const depoisParsed = parseScenarioInput(depoisText, 'DEPOIS');
  const errors = [...antesParsed.errors, ...depoisParsed.errors];

  const allCodes = Array.from(
    new Set([...antesParsed.map.keys(), ...depoisParsed.map.keys()])
  ).sort((a, b) =>
    a.localeCompare(b, 'pt-BR', { numeric: true, sensitivity: 'base' })
  );

  let totalFpasAntes = 0;
  let totalFpasDepois = 0;
  let totalRatAntes = 0;
  let totalRatDepois = 0;
  let totalTerceirosAntes = 0;
  let totalTerceirosDepois = 0;

  let alterados = 0;
  let semAlteracao = 0;

  const rows: ReconciliationRow[] = allCodes.map((codigo) => {
    const antesEntry = antesParsed.map.get(codigo);
    const depoisEntry = depoisParsed.map.get(codigo);

    const antes: EmployeeAmounts = antesEntry ?? {
      fpas: 0,
      rat: 0,
      terceiros: 0,
    };

    // Regra de Ausência (Herança Automática):
    // Se existir no "Antes" mas não constar no "Depois", copia os valores do "Antes" para o "Depois".
    const herdado = Boolean(antesEntry && !depoisEntry);
    const depois: EmployeeAmounts = depoisEntry ?? { ...antes };

    const variacaoFpas = depois.fpas - antes.fpas;
    const variacaoRat = depois.rat - antes.rat;
    const variacaoTerceiros = depois.terceiros - antes.terceiros;

    let status: ReconciliationStatus;
    if (herdado) {
      status = 'Inalterado';
      semAlteracao += 1;
    } else if (
      Math.abs(variacaoFpas) < ZERO_THRESHOLD &&
      Math.abs(variacaoRat) < ZERO_THRESHOLD &&
      Math.abs(variacaoTerceiros) < ZERO_THRESHOLD
    ) {
      status = 'Igual';
      semAlteracao += 1;
    } else {
      status = 'Alterado';
      alterados += 1;
    }

    totalFpasAntes += antes.fpas;
    totalFpasDepois += depois.fpas;
    totalRatAntes += antes.rat;
    totalRatDepois += depois.rat;
    totalTerceirosAntes += antes.terceiros;
    totalTerceirosDepois += depois.terceiros;

    return {
      codigo,
      fpasAntes: antes.fpas,
      fpasDepois: depois.fpas,
      variacaoFpas,
      ratAntes: antes.rat,
      ratDepois: depois.rat,
      variacaoRat,
      terceirosAntes: antes.terceiros,
      terceirosDepois: depois.terceiros,
      variacaoTerceiros,
      status,
      herdado,
    };
  });

  return {
    rows,
    summary: {
      fpas: {
        antes: totalFpasAntes,
        depois: totalFpasDepois,
        variacao: totalFpasDepois - totalFpasAntes,
      },
      rat: {
        antes: totalRatAntes,
        depois: totalRatDepois,
        variacao: totalRatDepois - totalRatAntes,
      },
      terceiros: {
        antes: totalTerceirosAntes,
        depois: totalTerceirosDepois,
        variacao: totalTerceirosDepois - totalTerceirosAntes,
      },
    },
    errors,
    counts: {
      total: rows.length,
      alterados,
      semAlteracao,
    },
  };
}

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatBRL(value: number): string {
  const safeValue = Math.abs(value) < ZERO_THRESHOLD ? 0 : value;
  return brlFormatter.format(safeValue);
}

export function formatVariacaoBRL(value: number): {
  text: string;
  tone: 'positive' | 'negative' | 'zero';
} {
  if (Math.abs(value) < ZERO_THRESHOLD) {
    return {
      text: brlFormatter.format(0),
      tone: 'zero',
    };
  }

  if (value > 0) {
    return {
      text: `+${brlFormatter.format(value)}`,
      tone: 'positive',
    };
  }

  return {
    text: brlFormatter.format(value),
    tone: 'negative',
  };
}

export const SAMPLE_ANTES = `1001 | 1.500,50 | 120,00 | 85,25
1002 | 2.340,10 | 187,20 | 132,60
1005 | 980,00 | 78,40 | 55,53
1003 | 3.120,75 | 249,66 | 176,84
1004 | 1.850,33 | 148,03 | 104,85`;

export const SAMPLE_DEPOIS = `1001 | 1.500,52 | 120,00 | 85,24
1002 | 2.340,10 | 187,20 | 132,60
1003 | 3.120,70 | 249,68 | 176,84
1004 | 1.850,33 | 148,03 | 104,85`;
