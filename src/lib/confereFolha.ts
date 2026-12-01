export type EventFieldType = 'currency' | 'integer';

export interface EventFieldDef {
  key: string;
  label: string;
  type: EventFieldType;
  placeholder: string;
}

export type EventoKind = 'calculation' | 'informative';

export interface EventoFolhaDef {
  codigo: number;
  nome: string;
  tipo: EventoKind;
  resumo: string;
  formula?: string;
  textoInformativo?: string;
  fields: EventFieldDef[];
  exemplo: Record<string, string>;
}

export interface Rational {
  num: bigint;
  den: bigint;
}

export interface ConfereFolhaCalculationResult {
  resultadoCents: bigint;
  resultadoFormatado: string;
  negativo: boolean;
  aplicacaoLinhas: [string, string, string];
  jiraMarkdown: string;
}

const RAW_EVENTOS: EventoFolhaDef[] = [
  {
    codigo: 152,
    nome: '13 Sal. Proporcional',
    tipo: 'calculation',
    resumo:
      'Calcula o 13º salário proporcional considerando avos, meses afastados e dedução do evento 99189.',
    formula:
      '152 — 13 Sal. Proporcional = [(Salário base ÷ 12) × (Número de avos − Número de meses afastado)] − Valor do evento 99189 (13º Paternidade Pago INSS)',
    fields: [
      {
        key: 'salarioBase',
        label: 'Salário base',
        type: 'currency',
        placeholder: '0,00',
      },
      {
        key: 'avos',
        label: 'Número de avos',
        type: 'integer',
        placeholder: '0',
      },
      {
        key: 'mesesAfastado',
        label: 'Número de meses afastado',
        type: 'integer',
        placeholder: '0',
      },
      {
        key: 'valor99189',
        label: 'Valor do evento 99189 (13º Paternidade Pago INSS)',
        type: 'currency',
        placeholder: '0,00',
      },
    ],
    exemplo: {
      salarioBase: '4.200,00',
      avos: '4',
      mesesAfastado: '0',
      valor99189: '750,00',
    },
  },
  {
    codigo: 99185,
    nome: 'Salário Paternidade',
    tipo: 'calculation',
    resumo:
      'Calcula o valor proporcional de salário-paternidade com base no salário base, médias e dias de afastamento.',
    formula:
      '99185 — Salário Paternidade = ((Salário base + Médias) ÷ Número de dias do mês) × Dias de afastamento',
    fields: [
      {
        key: 'salarioBase',
        label: 'Salário base',
        type: 'currency',
        placeholder: '0,00',
      },
      {
        key: 'medias',
        label: 'Médias (Informe a soma das médias aplicáveis.)',
        type: 'currency',
        placeholder: '0,00',
      },
      {
        key: 'diasMes',
        label: 'Número de dias do mês',
        type: 'integer',
        placeholder: '0',
      },
      {
        key: 'diasAfastamento',
        label: 'Dias de afastamento',
        type: 'integer',
        placeholder: '0',
      },
    ],
    exemplo: {
      salarioBase: '4.950,00',
      medias: '0,00',
      diasMes: '30',
      diasAfastamento: '8',
    },
  },
  {
    codigo: 99186,
    nome: '13º/ Médias Sal. Paternidade',
    tipo: 'calculation',
    resumo:
      'Calcula o reflexo de 13º e médias sobre os dias de licença-paternidade na folha mensal.',
    formula:
      '99186 — 13º/ Médias Sal. Paternidade = (((Remuneração + Médias) ÷ 30) ÷ Meses considerados) × Dias de licença paternidade',
    fields: [
      {
        key: 'remuneracao',
        label: 'Remuneração correspondente ao total de direito ao 13º salário',
        type: 'currency',
        placeholder: '0,00',
      },
      {
        key: 'medias',
        label: 'Médias (Informe a soma das médias aplicáveis.)',
        type: 'currency',
        placeholder: '0,00',
      },
      {
        key: 'mesesConsiderados',
        label: 'Meses considerados no cálculo',
        type: 'integer',
        placeholder: '0',
      },
      {
        key: 'diasLicenca',
        label: 'Dias de licença paternidade',
        type: 'integer',
        placeholder: '0',
      },
    ],
    exemplo: {
      remuneracao: '4.800,00',
      medias: '300,00',
      mesesConsiderados: '12',
      diasLicenca: '5',
    },
  },
  {
    codigo: 99187,
    nome: '13º/ Médias Sal.Pater. Resc.',
    tipo: 'calculation',
    resumo:
      'Calcula o reflexo de 13º e médias sobre os dias de licença-paternidade no ano para rescisão.',
    formula:
      '99187 — 13º/ Médias Sal.Pater. Resc. = (((Remuneração + Médias) ÷ 30) ÷ Meses considerados) × Dias de licença-paternidade',
    fields: [
      {
        key: 'remuneracao',
        label: 'Remuneração correspondente ao total de direito ao 13º salário',
        type: 'currency',
        placeholder: '0,00',
      },
      {
        key: 'medias',
        label: 'Médias (Informe a soma das médias aplicáveis.)',
        type: 'currency',
        placeholder: '0,00',
      },
      {
        key: 'mesesConsiderados',
        label: 'Meses considerados no cálculo',
        type: 'integer',
        placeholder: '0',
      },
      {
        key: 'diasLicencaAno',
        label: 'Dias de licença-paternidade no ano',
        type: 'integer',
        placeholder: '0',
      },
    ],
    exemplo: {
      remuneracao: '4.840,00',
      medias: '438,31',
      mesesConsiderados: '12',
      diasLicencaAno: '10',
    },
  },
  {
    codigo: 99188,
    nome: 'Sal. Paternidade Pago pelo INSS',
    tipo: 'calculation',
    resumo:
      'Calcula o valor do salário-paternidade pago pelo INSS proporcional aos dias de afastamento.',
    formula:
      '99188 — Sal. Paternidade Pago pelo INSS = ((Salário base + Médias) ÷ Número de dias do mês) × Dias de afastamento',
    fields: [
      {
        key: 'salarioBase',
        label: 'Salário base',
        type: 'currency',
        placeholder: '0,00',
      },
      {
        key: 'medias',
        label: 'Médias (Informe a soma das médias aplicáveis.)',
        type: 'currency',
        placeholder: '0,00',
      },
      {
        key: 'diasMes',
        label: 'Número de dias do mês',
        type: 'integer',
        placeholder: '0',
      },
      {
        key: 'diasAfastamento',
        label: 'Dias de afastamento',
        type: 'integer',
        placeholder: '0',
      },
    ],
    exemplo: {
      salarioBase: '3.850,00',
      medias: '306,25',
      diasMes: '30',
      diasAfastamento: '3',
    },
  },
  {
    codigo: 99189,
    nome: '13º Paternidade Pago INSS',
    tipo: 'informative',
    resumo:
      'Evento informativo referente ao benefício de 13º paternidade pago pelo INSS.',
    textoInformativo:
      'Refere-se ao valor informado na rotina Módulos > 13º Salário > Informação do benefício pago pelo INSS.',
    fields: [],
    exemplo: {},
  },
  {
    codigo: 99192,
    nome: 'Sal. Paternidade – Emp. Cidada',
    tipo: 'calculation',
    resumo:
      'Calcula a prorrogação do salário-paternidade no programa Empresa Cidadã.',
    formula:
      '99192 — Sal. Paternidade – Emp. Cidada = ((Salário base + Médias) ÷ Número de dias do mês) × Dias de prorrogação',
    fields: [
      {
        key: 'salarioBase',
        label: 'Salário base',
        type: 'currency',
        placeholder: '0,00',
      },
      {
        key: 'medias',
        label: 'Médias (Informe a soma das médias aplicáveis.)',
        type: 'currency',
        placeholder: '0,00',
      },
      {
        key: 'diasMes',
        label: 'Número de dias do mês',
        type: 'integer',
        placeholder: '0',
      },
      {
        key: 'diasProrrogacao',
        label: 'Dias de prorrogação',
        type: 'integer',
        placeholder: '0',
      },
    ],
    exemplo: {
      salarioBase: '3.000,00',
      medias: '290,02',
      diasMes: '30',
      diasProrrogacao: '15',
    },
  },
];

export const EVENTOS_FOLHA: EventoFolhaDef[] = [...RAW_EVENTOS].sort(
  (a, b) => a.codigo - b.codigo
);

export function getEventoByCodigo(codigo: number): EventoFolhaDef | undefined {
  return EVENTOS_FOLHA.find((ev) => ev.codigo === codigo);
}

/**
 * Converte string monetária brasileira (com ou sem R$, ponto de milhar e vírgula decimal)
 * para centavos inteiros em BigInt. Retorna null se inválido ou negativo.
 */
export function parseCurrencyToCents(raw: string): bigint | null {
  const cleaned = raw.trim().replace(/^R\$\s*/i, '').trim();
  if (!cleaned || cleaned.startsWith('-')) return null;

  if (!/^[\d.,]+$/.test(cleaned)) return null;

  let intStr = '';
  let decStr = '00';

  if (cleaned.includes(',')) {
    const parts = cleaned.split(',');
    if (parts.length !== 2) return null;
    if (parts[1].includes('.') || parts[1].length === 0 || parts[1].length > 2) {
      return null;
    }
    const rawInt = parts[0].replace(/\./g, '');
    if (!/^\d+$/.test(rawInt)) return null;
    intStr = rawInt;
    decStr = parts[1].padEnd(2, '0');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    intStr = cleaned.replace(/\./g, '');
  } else if (/^\d+$/.test(cleaned)) {
    intStr = cleaned;
  } else {
    return null;
  }

  return BigInt(intStr) * 100n + BigInt(decStr);
}

export function parseNonNegativeInteger(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isSafeInteger(num) ? num : null;
}

/**
 * Arredondamento metade para longe de zero (half-away-from-zero)
 * aplicado sobre uma fração exata em centavos.
 */
export function roundHalfAwayFromZero(num: bigint, den: bigint): bigint {
  if (den <= 0n) {
    throw new Error('Denominador deve ser positivo.');
  }
  const negative = num < 0n;
  const absNum = negative ? -num : num;
  const quotient = absNum / den;
  const remainder = absNum % den;
  const roundedAbs = remainder * 2n >= den ? quotient + 1n : quotient;
  return negative ? -roundedAbs : roundedAbs;
}

/**
 * Formata centavos BigInt como R$ 0.000,00 (ou -R$ 0.000,00 se negativo).
 */
export function formatCentsBRL(cents: bigint): string {
  const negative = cents < 0n;
  const absCents = negative ? -cents : cents;
  const intPart = absCents / 100n;
  const decPart = (absCents % 100n).toString().padStart(2, '0');

  const intFormatted = intPart
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return `${negative ? '-' : ''}R$ ${intFormatted},${decPart}`;
}

function formatRationalApproxBRL(num: bigint, den: bigint): string {
  const rounded = roundHalfAwayFromZero(num, den);
  return formatCentsBRL(rounded);
}

export function validateEventoInputs(
  evento: EventoFolhaDef,
  values: Record<string, string>
): string[] {
  const errors: string[] = [];

  for (const field of evento.fields) {
    const raw = (values[field.key] ?? '').trim();
    if (!raw) {
      errors.push(`Informe o campo "${field.label}".`);
      continue;
    }

    if (field.type === 'currency') {
      const parsed = parseCurrencyToCents(raw);
      if (parsed === null) {
        errors.push(
          `Valor inválido em "${field.label}". Use formato brasileiro não negativo (ex: 1.500,00).`
        );
      }
    } else {
      const parsed = parseNonNegativeInteger(raw);
      if (parsed === null) {
        errors.push(
          `Valor inválido em "${field.label}". Informe um número inteiro não negativo.`
        );
      }
    }
  }

  if (errors.length > 0) return errors;

  // Validações de coerência lógica por evento
  if (evento.codigo === 152) {
    const avos = parseNonNegativeInteger(values.avos)!;
    const mesesAfastado = parseNonNegativeInteger(values.mesesAfastado)!;

    if (avos < 0 || avos > 12) {
      errors.push('O "Número de avos" deve estar entre 0 e 12.');
    }
    if (mesesAfastado < 0 || mesesAfastado > 12) {
      errors.push('O "Número de meses afastado" deve estar entre 0 e 12.');
    }
    if (mesesAfastado > avos) {
      errors.push(
        'O "Número de meses afastado" não pode ser maior que o "Número de avos".'
      );
    }
  }

  if (
    evento.codigo === 99185 ||
    evento.codigo === 99188 ||
    evento.codigo === 99192
  ) {
    const diasMes = parseNonNegativeInteger(values.diasMes)!;
    const diasKey =
      evento.codigo === 99192 ? 'diasProrrogacao' : 'diasAfastamento';
    const diasLabel =
      evento.codigo === 99192 ? 'Dias de prorrogação' : 'Dias de afastamento';
    const dias = parseNonNegativeInteger(values[diasKey])!;

    if (diasMes < 1 || diasMes > 31) {
      errors.push('O "Número de dias do mês" deve estar entre 1 e 31.');
    }
    if (dias > diasMes) {
      errors.push(
        `Os "${diasLabel}" não podem ser maiores que o "Número de dias do mês".`
      );
    }
  }

  if (evento.codigo === 99186 || evento.codigo === 99187) {
    const mesesConsiderados = parseNonNegativeInteger(values.mesesConsiderados)!;
    if (mesesConsiderados < 1 || mesesConsiderados > 12) {
      errors.push('Os "Meses considerados no cálculo" devem estar entre 1 e 12.');
    }

    if (evento.codigo === 99187) {
      const diasLicencaAno = parseNonNegativeInteger(values.diasLicencaAno)!;
      if (diasLicencaAno < 0 || diasLicencaAno > 366) {
        errors.push(
          'Os "Dias de licença-paternidade no ano" devem estar entre 0 e 366.'
        );
      }
    }
  }

  return errors;
}

export function calcularEventoFolha(
  evento: EventoFolhaDef,
  values: Record<string, string>
): { result: ConfereFolhaCalculationResult | null; errors: string[] } {
  if (evento.tipo === 'informative') {
    return { result: null, errors: [] };
  }

  const errors = validateEventoInputs(evento, values);
  if (errors.length > 0) {
    return { result: null, errors };
  }

  let resultadoCents = 0n;
  let aplicacaoLinhas: [string, string, string];
  let camposMarkdown: string[];

  if (evento.codigo === 152) {
    const salarioBase = parseCurrencyToCents(values.salarioBase)!;
    const avos = BigInt(parseNonNegativeInteger(values.avos)!);
    const mesesAfastado = BigInt(parseNonNegativeInteger(values.mesesAfastado)!);
    const valor99189 = parseCurrencyToCents(values.valor99189)!;

    const avosEfetivos = avos - mesesAfastado;
    const num = salarioBase * avosEfetivos - valor99189 * 12n;
    const den = 12n;
    resultadoCents = roundHalfAwayFromZero(num, den);

    const resultadoFmt = formatCentsBRL(resultadoCents);
    const umAvosApprox = formatRationalApproxBRL(salarioBase, 12n);
    const brutoApprox = formatRationalApproxBRL(salarioBase * avosEfetivos, 12n);

    aplicacaoLinhas = [
      `[(${formatCentsBRL(salarioBase)} ÷ 12) × (${avos} − ${mesesAfastado})] − ${formatCentsBRL(valor99189)}`,
      `[${umAvosApprox} × ${avosEfetivos}] − ${formatCentsBRL(valor99189)} = ${brutoApprox} − ${formatCentsBRL(valor99189)}`,
      `${evento.codigo} — ${evento.nome} = ${resultadoFmt}`,
    ];

    camposMarkdown = [
      `- Salário base: ${formatCentsBRL(salarioBase)}`,
      `- Número de avos: ${avos}`,
      `- Número de meses afastado: ${mesesAfastado}`,
      `- Valor do evento 99189 (13º Paternidade Pago INSS): ${formatCentsBRL(valor99189)}`,
    ];
  } else if (
    evento.codigo === 99185 ||
    evento.codigo === 99188 ||
    evento.codigo === 99192
  ) {
    const salarioBase = parseCurrencyToCents(values.salarioBase)!;
    const medias = parseCurrencyToCents(values.medias)!;
    const diasMes = BigInt(parseNonNegativeInteger(values.diasMes)!);
    const diasKey =
      evento.codigo === 99192 ? 'diasProrrogacao' : 'diasAfastamento';
    const diasLabel =
      evento.codigo === 99192 ? 'Dias de prorrogação' : 'Dias de afastamento';
    const dias = BigInt(parseNonNegativeInteger(values[diasKey])!);

    const somaBase = salarioBase + medias;
    const num = somaBase * dias;
    const den = diasMes;
    resultadoCents = roundHalfAwayFromZero(num, den);

    const resultadoFmt = formatCentsBRL(resultadoCents);
    const valorDiaApprox = formatRationalApproxBRL(somaBase, diasMes);

    aplicacaoLinhas = [
      `((${formatCentsBRL(salarioBase)} + ${formatCentsBRL(medias)}) ÷ ${diasMes}) × ${dias}`,
      `(${formatCentsBRL(somaBase)} ÷ ${diasMes}) × ${dias} = ${valorDiaApprox} × ${dias}`,
      `${evento.codigo} — ${evento.nome} = ${resultadoFmt}`,
    ];

    camposMarkdown = [
      `- Salário base: ${formatCentsBRL(salarioBase)}`,
      `- Médias (Informe a soma das médias aplicáveis.): ${formatCentsBRL(medias)}`,
      `- Número de dias do mês: ${diasMes}`,
      `- ${diasLabel}: ${dias}`,
    ];
  } else if (evento.codigo === 99186 || evento.codigo === 99187) {
    const remuneracao = parseCurrencyToCents(values.remuneracao)!;
    const medias = parseCurrencyToCents(values.medias)!;
    const mesesConsiderados = BigInt(
      parseNonNegativeInteger(values.mesesConsiderados)!
    );
    const diasKey =
      evento.codigo === 99187 ? 'diasLicencaAno' : 'diasLicenca';
    const diasLabel =
      evento.codigo === 99187
        ? 'Dias de licença-paternidade no ano'
        : 'Dias de licença paternidade';
    const dias = BigInt(parseNonNegativeInteger(values[diasKey])!);

    const somaBase = remuneracao + medias;
    const num = somaBase * dias;
    const den = 30n * mesesConsiderados;
    resultadoCents = roundHalfAwayFromZero(num, den);

    const resultadoFmt = formatCentsBRL(resultadoCents);
    const baseDiaApprox = formatRationalApproxBRL(somaBase, 30n);

    aplicacaoLinhas = [
      `(((${formatCentsBRL(remuneracao)} + ${formatCentsBRL(medias)}) ÷ 30) ÷ ${mesesConsiderados}) × ${dias}`,
      `(${formatCentsBRL(somaBase)} ÷ 30 ÷ ${mesesConsiderados}) × ${dias} = (${baseDiaApprox} ÷ ${mesesConsiderados}) × ${dias}`,
      `${evento.codigo} — ${evento.nome} = ${resultadoFmt}`,
    ];

    camposMarkdown = [
      `- Remuneração correspondente ao total de direito ao 13º salário: ${formatCentsBRL(remuneracao)}`,
      `- Médias (Informe a soma das médias aplicáveis.): ${formatCentsBRL(medias)}`,
      `- Meses considerados no cálculo: ${mesesConsiderados}`,
      `- ${diasLabel}: ${dias}`,
    ];
  } else {
    return { result: null, errors: ['Evento não suportado.'] };
  }

  const jiraMarkdown = [
    `**Demonstração do cálculo do evento — ${evento.codigo} — ${evento.nome}**`,
    '',
    ...camposMarkdown,
    '',
    '**Fórmula**',
    '',
    evento.formula ?? '',
    '',
    '**Aplicação**',
    '',
    `${aplicacaoLinhas[0]}  `,
    `${aplicacaoLinhas[1]}  `,
    `**${aplicacaoLinhas[2]}**`,
  ].join('\n');

  return {
    result: {
      resultadoCents,
      resultadoFormatado: formatCentsBRL(resultadoCents),
      negativo: resultadoCents < 0n,
      aplicacaoLinhas,
      jiraMarkdown,
    },
    errors: [],
  };
}
