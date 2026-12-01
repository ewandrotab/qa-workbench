export interface AfastamentoInput {
  id: string;
  inicio: string; // YYYY-MM-DD
  retorno: string; // YYYY-MM-DD
}

export interface PeriodoCalculado {
  numero: number;
  inicioFormatado: string; // DD/MM/AAAA
  retornoFormatado: string; // DD/MM/AAAA
  dias: number;
}

export interface CompetenciaCalculada {
  competencia: string; // MM/AAAA
  sortKey: number; // year * 100 + month
  dias: number;
}

export interface AfastamentoValidationError {
  periodoNumero: number;
  mensagem: string;
}

export interface AfastamentoResult {
  periodos: PeriodoCalculado[];
  competencias: CompetenciaCalculada[];
  totalDias: number;
}

const MS_PER_DAY = 86_400_000;

/**
 * Faz o parse manual de YYYY-MM-DD e normaliza com Date.UTC(ano, mes - 1, dia).
 * Retorna null se a string não for uma data calendário válida.
 */
export function parseDateUTC(dateStr: string): number | null {
  const trimmed = dateStr.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;

  const ano = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);

  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;

  const utcMs = Date.UTC(ano, mes - 1, dia);
  const check = new Date(utcMs);

  if (
    check.getUTCFullYear() !== ano ||
    check.getUTCMonth() !== mes - 1 ||
    check.getUTCDate() !== dia
  ) {
    return null;
  }

  return utcMs;
}

export function formatDateBR(utcMs: number): string {
  const d = new Date(utcMs);
  const dia = String(d.getUTCDate()).padStart(2, '0');
  const mes = String(d.getUTCMonth() + 1).padStart(2, '0');
  const ano = d.getUTCFullYear();
  return `${dia}/${mes}/${ano}`;
}

export function formatCompetencia(ano: number, mesZeroBased: number): string {
  const mes = String(mesZeroBased + 1).padStart(2, '0');
  return `${mes}/${ano}`;
}

export function validateAfastamentos(
  inputs: AfastamentoInput[]
): AfastamentoValidationError[] {
  const errors: AfastamentoValidationError[] = [];

  inputs.forEach((item, index) => {
    const periodoNumero = index + 1;

    if (!item.inicio.trim() && !item.retorno.trim()) {
      errors.push({
        periodoNumero,
        mensagem: `Período ${periodoNumero}: preencha as datas de início e retorno do afastamento.`,
      });
      return;
    }

    if (!item.inicio.trim()) {
      errors.push({
        periodoNumero,
        mensagem: `Período ${periodoNumero}: informe a data de início do afastamento.`,
      });
      return;
    }

    if (!item.retorno.trim()) {
      errors.push({
        periodoNumero,
        mensagem: `Período ${periodoNumero}: informe a data de retorno do afastamento.`,
      });
      return;
    }

    const inicioMs = parseDateUTC(item.inicio);
    const retornoMs = parseDateUTC(item.retorno);

    if (inicioMs === null || retornoMs === null) {
      errors.push({
        periodoNumero,
        mensagem: `Período ${periodoNumero}: data inválida informada.`,
      });
      return;
    }

    if (retornoMs < inicioMs) {
      errors.push({
        periodoNumero,
        mensagem: `Período ${periodoNumero}: a data de retorno (${formatDateBR(retornoMs)}) não pode ser anterior à data de início (${formatDateBR(inicioMs)}).`,
      });
    }
  });

  return errors;
}

export function calcularAfastamentos(
  inputs: AfastamentoInput[]
): { result: AfastamentoResult | null; errors: AfastamentoValidationError[] } {
  const errors = validateAfastamentos(inputs);
  if (errors.length > 0) {
    return { result: null, errors };
  }

  const periodos: PeriodoCalculado[] = [];
  const competenciasMap = new Map<number, { competencia: string; dias: number }>();
  let totalDias = 0;

  inputs.forEach((item, index) => {
    const inicioMs = parseDateUTC(item.inicio)!;
    const retornoMs = parseDateUTC(item.retorno)!;
    const dias = Math.round((retornoMs - inicioMs) / MS_PER_DAY);

    periodos.push({
      numero: index + 1,
      inicioFormatado: formatDateBR(inicioMs),
      retornoFormatado: formatDateBR(retornoMs),
      dias,
    });

    totalDias += dias;

    // Decomposição do intervalo [inicio, retorno - 1 dia] mês a mês em UTC
    if (dias > 0) {
      const ultimoDiaAfastadoMs = retornoMs - MS_PER_DAY;
      let cursorMs = inicioMs;

      while (cursorMs <= ultimoDiaAfastadoMs) {
        const cursorDate = new Date(cursorMs);
        const ano = cursorDate.getUTCFullYear();
        const mes = cursorDate.getUTCMonth();

        // Último dia do mês corrente em UTC
        const fimMesMs = Date.UTC(ano, mes + 1, 0);
        const fimSegmentoMs = Math.min(ultimoDiaAfastadoMs, fimMesMs);
        const diasNoMes = Math.round((fimSegmentoMs - cursorMs) / MS_PER_DAY) + 1;

        const sortKey = ano * 100 + (mes + 1);
        const competenciaLabel = formatCompetencia(ano, mes);
        const atual = competenciasMap.get(sortKey);

        if (atual) {
          atual.dias += diasNoMes;
        } else {
          competenciasMap.set(sortKey, {
            competencia: competenciaLabel,
            dias: diasNoMes,
          });
        }

        // Avança para o primeiro dia do mês seguinte em UTC
        cursorMs = Date.UTC(ano, mes + 1, 1);
      }
    }
  });

  const competencias: CompetenciaCalculada[] = Array.from(competenciasMap.entries())
    .sort(([keyA], [keyB]) => keyA - keyB)
    .map(([sortKey, data]) => ({
      competencia: data.competencia,
      sortKey,
      dias: data.dias,
    }));

  return {
    result: {
      periodos,
      competencias,
      totalDias,
    },
    errors: [],
  };
}

export const SAMPLE_AFASTAMENTOS: Omit<AfastamentoInput, 'id'>[] = [
  { inicio: '2024-02-15', retorno: '2024-03-05' }, // 19 dias (ano bissexto)
  { inicio: '2025-12-20', retorno: '2026-01-10' }, // 21 dias (virada de ano)
  { inicio: '2026-04-01', retorno: '2026-04-16' }, // 15 dias (regular)
];
