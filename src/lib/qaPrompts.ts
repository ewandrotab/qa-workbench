export interface QaPromptRecord {
  id: string;
  code: number | null;
  title: string;
  category: string;
  content: string;
  is_system: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface QaPromptSeed {
  code: number;
  title: string;
  category: string;
  content: string;
  is_system: boolean;
}

export interface PromptVariable {
  /** Identificador único desta variável no prompt */
  key: string;
  /** Rótulo amigável para exibição no formulário (ex.: "Antes", "Requisito" ou texto interno do colchete) */
  label: string;
  /** Texto original dentro dos colchetes, sem [ ] */
  placeholder: string;
  /** Índices das ocorrências `[...]` correspondentes na ordem em que aparecem no texto */
  occurrenceIndices: number[];
}

export type PromptOriginFilter = 'all' | 'favorites' | 'system' | 'custom';

export interface PromptFilterOptions {
  search: string;
  category: string;
  origin: PromptOriginFilter;
  favoriteIds: ReadonlySet<string>;
}

export const DEFAULT_PROMPT_CATEGORIES: readonly string[] = [
  'Análise de requisitos',
  'Criação de cenários de teste',
  'Dados e variações de teste',
  'BDD e comportamento',
  'Testes de interface',
  'Relato e análise de bugs',
  'Análise de riscos',
  'Regressão e mudanças',
  'Documentação e comunicação',
  'IA como apoio ao trabalho de QA',
];

export const DEFAULT_QA_PROMPTS: readonly QaPromptSeed[] = [
  // 01 Análise de requisitos
  {
    code: 1,
    category: 'Análise de requisitos',
    title: 'Analisar um requisito',
    is_system: true,
    content: `Analise o requisito abaixo como um profissional de QA. Identifique possíveis problemas, ambiguidades, informações ausentes e pontos que precisam de esclarecimento. Apresente o resultado de forma simples e organizada.

Requisito: [cole o requisito aqui]`,
  },
  {
    code: 2,
    category: 'Análise de requisitos',
    title: 'Encontrar ambiguidades',
    is_system: true,
    content: `Analise este requisito procurando frases ou informações que possam ter mais de uma interpretação. Para cada possível ambiguidade, explique por que ela pode gerar dúvidas e sugira uma pergunta que o QA poderia fazer ao responsável pelo requisito.

Requisito: [cole o requisito aqui]`,
  },
  {
    code: 3,
    category: 'Análise de requisitos',
    title: 'Identificar regras de negócio',
    is_system: true,
    content: `Leia o requisito abaixo e identifique todas as regras de negócio que precisam ser consideradas nos testes. Separe as regras em uma lista simples.

Requisito: [cole o requisito aqui]`,
  },
  {
    code: 4,
    category: 'Análise de requisitos',
    title: 'Identificar informações faltantes',
    is_system: true,
    content: `Analise este requisito e liste quais informações importantes estão faltando para que um profissional de QA consiga testar a funcionalidade adequadamente.

Considere, quando aplicável:
• entradas
• resultados esperados
• regras
• mensagens
• permissões
• situações de erro
• exceções

Requisito: [cole o requisito aqui]`,
  },
  {
    code: 5,
    category: 'Análise de requisitos',
    title: 'Criar perguntas para o responsável pelo requisito',
    is_system: true,
    content: `Com base no requisito abaixo, crie uma lista de perguntas que um profissional de QA deveria fazer antes de iniciar os testes.

Priorize perguntas que possam revelar regras de negócio, exceções, comportamentos inesperados ou informações ausentes.

Requisito: [cole o requisito aqui]`,
  },

  // 02 Criação de cenários de teste
  {
    code: 6,
    category: 'Criação de cenários de teste',
    title: 'Criar cenários de teste',
    is_system: true,
    content: `A partir do requisito abaixo, crie cenários de teste que cubram os principais comportamentos esperados da funcionalidade.

Para cada cenário, informe:
• título
• objetivo
• resultado esperado

Não crie casos excessivamente detalhados neste momento.

Requisito: [cole o requisito aqui]`,
  },
  {
    code: 7,
    category: 'Criação de cenários de teste',
    title: 'Cenários positivos',
    is_system: true,
    content: `Analise a funcionalidade abaixo e crie cenários de teste positivos, considerando situações em que o usuário fornece informações válidas e segue o fluxo esperado.

Funcionalidade: [descreva a funcionalidade]`,
  },
  {
    code: 8,
    category: 'Criação de cenários de teste',
    title: 'Cenários negativos',
    is_system: true,
    content: `Analise a funcionalidade abaixo e crie cenários de teste negativos. Considere entradas inválidas, informações ausentes, limites, combinações inesperadas e comportamentos que possam causar erros.

Funcionalidade: [descreva a funcionalidade]`,
  },
  {
    code: 9,
    category: 'Criação de cenários de teste',
    title: 'Cenários de exceção',
    is_system: true,
    content: `Identifique possíveis situações de exceção para a funcionalidade abaixo. Para cada situação, explique o que poderia acontecer e qual comportamento seria esperado do sistema.

Funcionalidade: [descreva a funcionalidade]`,
  },
  {
    code: 10,
    category: 'Criação de cenários de teste',
    title: 'Casos de teste a partir de uma história',
    is_system: true,
    content: `Transforme a história de usuário abaixo em uma lista de casos de teste.

Para cada caso, apresente:
• título
• pré-condições
• passos principais
• resultado esperado

História de usuário: [cole a história aqui]`,
  },

  // 03 Dados e variações de teste
  {
    code: 11,
    category: 'Dados e variações de teste',
    title: 'Criar dados de teste',
    is_system: true,
    content: `Com base na funcionalidade abaixo, sugira exemplos de dados que podem ser utilizados nos testes.

Inclua:
• dados válidos
• dados inválidos
• dados vazios
• valores mínimos
• valores máximos
• valores próximos aos limites

Funcionalidade: [descreva a funcionalidade]`,
  },
  {
    code: 12,
    category: 'Dados e variações de teste',
    title: 'Testar limites',
    is_system: true,
    content: `Analise o campo ou regra abaixo e sugira valores para testar os limites.

Considere:
• abaixo do limite
• exatamente no limite
• acima do limite

Explique também o resultado esperado para cada situação.

Regra: [descreva a regra]`,
  },
  {
    code: 13,
    category: 'Dados e variações de teste',
    title: 'Combinações de dados',
    is_system: true,
    content: `Analise os dados de entrada abaixo e sugira combinações importantes que deveriam ser testadas. Explique por que cada combinação pode ser relevante.

Dados: [informe os dados]`,
  },
  {
    code: 14,
    category: 'Dados e variações de teste',
    title: 'Casos extremos',
    is_system: true,
    content: `Analise esta funcionalidade e identifique situações extremas que poderiam revelar problemas no sistema.

Considere valores muito baixos, muito altos, campos vazios, textos muito grandes, ações repetidas e outras situações relevantes.

Funcionalidade: [descreva a funcionalidade]`,
  },
  {
    code: 15,
    category: 'Dados e variações de teste',
    title: 'Dados inválidos',
    is_system: true,
    content: `Crie uma lista de dados inválidos que deveriam ser utilizados para testar esta funcionalidade. Para cada exemplo, informe qual comportamento seria esperado do sistema.

Funcionalidade: [descreva a funcionalidade]`,
  },

  // 04 BDD e comportamento
  {
    code: 16,
    category: 'BDD e comportamento',
    title: 'Criar cenário BDD',
    is_system: true,
    content: `Transforme o requisito abaixo em cenários BDD utilizando uma estrutura simples de:

Dado que / Quando / Então

Crie cenários positivos e negativos.

Requisito: [cole o requisito]`,
  },
  {
    code: 17,
    category: 'BDD e comportamento',
    title: 'Melhorar cenário BDD',
    is_system: true,
    content: `Analise o cenário BDD abaixo. Identifique problemas de clareza, informações desnecessárias ou comportamentos que não estão bem definidos. Depois, apresente uma versão melhorada.

Cenário: [cole o cenário]`,
  },
  {
    code: 18,
    category: 'BDD e comportamento',
    title: 'BDD a partir de história de usuário',
    is_system: true,
    content: `Transforme a história de usuário abaixo em cenários BDD. Considere o comportamento esperado do usuário e as principais regras de negócio.

História: [cole a história]`,
  },
  {
    code: 19,
    category: 'BDD e comportamento',
    title: 'Identificar cenários ausentes no BDD',
    is_system: true,
    content: `Analise os cenários BDD abaixo e identifique situações importantes que ainda não estão cobertas.

Explique quais cenários estão faltando e por que deveriam ser considerados.

Cenários: [cole os cenários]`,
  },
  {
    code: 20,
    category: 'BDD e comportamento',
    title: 'Revisar linguagem de BDD',
    is_system: true,
    content: `Revise os cenários abaixo para verificar se estão escritos de forma clara, objetiva e compreensível para pessoas de negócio, desenvolvimento e QA.

Não altere a regra de negócio. Apenas melhore a clareza.

Cenários: [cole os cenários]`,
  },

  // 05 Testes de interface
  {
    code: 21,
    category: 'Testes de interface',
    title: 'Checklist de uma tela',
    is_system: true,
    content: `Crie um checklist de testes para a tela abaixo.

Considere:
• campos
• botões
• mensagens
• navegação
• validações
• estados da tela
• comportamento esperado

Tela: [descreva a tela]`,
  },
  {
    code: 22,
    category: 'Testes de interface',
    title: 'Testes de formulário',
    is_system: true,
    content: `Crie cenários de teste para o formulário abaixo.

Considere campos obrigatórios, campos opcionais, formatos inválidos, limites, mensagens de erro e envio do formulário.

Formulário: [descreva o formulário]`,
  },
  {
    code: 23,
    category: 'Testes de interface',
    title: 'Testes de usabilidade',
    is_system: true,
    content: `Analise a funcionalidade abaixo do ponto de vista de um usuário. Identifique possíveis problemas de clareza, facilidade de uso, mensagens, navegação e compreensão.

Apresente os pontos como itens que poderiam ser verificados durante os testes.

Funcionalidade: [descreva a funcionalidade]`,
  },
  {
    code: 24,
    category: 'Testes de interface',
    title: 'Testes em diferentes dispositivos',
    is_system: true,
    content: `Crie um checklist para testar a funcionalidade abaixo em diferentes tamanhos de tela e dispositivos.

Considere possíveis diferenças de navegação, visualização, campos, botões e conteúdo.

Funcionalidade: [descreva a funcionalidade]`,
  },
  {
    code: 25,
    category: 'Testes de interface',
    title: 'Mensagens de erro',
    is_system: true,
    content: `Analise as mensagens de erro da funcionalidade abaixo. Sugira situações que deveriam apresentar mensagens ao usuário e descreva como uma mensagem clara deveria se comportar.

Funcionalidade: [descreva a funcionalidade]`,
  },

  // 06 Relato e análise de bugs
  {
    code: 26,
    category: 'Relato e análise de bugs',
    title: 'Criar um bug report',
    is_system: true,
    content: `Transforme a descrição abaixo em um relato de bug claro e organizado.

Estruture o resultado com:
• título
• descrição
• passos para reproduzir
• resultado atual
• resultado esperado
• evidências que deveriam ser anexadas

Descrição do problema: [descreva o problema]`,
  },
  {
    code: 27,
    category: 'Relato e análise de bugs',
    title: 'Melhorar um bug report',
    is_system: true,
    content: `Revise o bug report abaixo. Identifique informações ausentes, trechos pouco claros e possíveis melhorias. Depois, apresente uma versão revisada sem alterar os fatos apresentados.

Bug report: [cole o bug]`,
  },
  {
    code: 28,
    category: 'Relato e análise de bugs',
    title: 'Identificar informações faltantes no bug',
    is_system: true,
    content: `Analise este relato de problema e diga quais informações adicionais seriam necessárias para que outra pessoa consiga reproduzir o problema.

Relato: [cole o relato]`,
  },
  {
    code: 29,
    category: 'Relato e análise de bugs',
    title: 'Investigar possíveis causas',
    is_system: true,
    content: `Com base apenas nas informações apresentadas abaixo, liste possíveis causas para o comportamento observado.

Não determine uma causa como certa. Separe claramente hipóteses de fatos observados.

Problema: [descreva o problema]`,
  },
  {
    code: 30,
    category: 'Relato e análise de bugs',
    title: 'Criar perguntas para investigação',
    is_system: true,
    content: `Crie perguntas que um profissional de QA poderia fazer para investigar melhor o problema abaixo.

Priorize perguntas sobre ambiente, dados utilizados, sequência de ações, frequência e condições necessárias para reproduzir o problema.

Problema: [descreva o problema]`,
  },

  // 07 Análise de riscos
  {
    code: 31,
    category: 'Análise de riscos',
    title: 'Identificar riscos',
    is_system: true,
    content: `Analise a funcionalidade abaixo e identifique os principais riscos relacionados à qualidade.

Para cada risco, explique:
• o que pode dar errado
• quem pode ser afetado
• qual seria o impacto

Funcionalidade: [descreva a funcionalidade]`,
  },
  {
    code: 32,
    category: 'Análise de riscos',
    title: 'Priorizar testes',
    is_system: true,
    content: `Com base nos riscos identificados abaixo, sugira quais áreas deveriam receber maior atenção durante os testes.

Explique os motivos da priorização sem assumir que todos os riscos possuem a mesma importância.

Riscos: [liste os riscos]`,
  },
  {
    code: 33,
    category: 'Análise de riscos',
    title: 'Riscos de uma nova funcionalidade',
    is_system: true,
    content: `Analise esta nova funcionalidade e liste os principais riscos que deveriam ser considerados antes da publicação.

Considere regras de negócio, experiência do usuário, dados, integrações e possíveis impactos em funcionalidades existentes.

Funcionalidade: [descreva a funcionalidade]`,
  },
  {
    code: 34,
    category: 'Análise de riscos',
    title: 'Matriz de risco',
    is_system: true,
    content: `Organize os riscos abaixo considerando duas dimensões:
• probabilidade de ocorrer
• impacto caso ocorra

Explique de forma simples como cada risco foi classificado.

Riscos: [liste os riscos]`,
  },
  {
    code: 35,
    category: 'Análise de riscos',
    title: 'Testes baseados em risco',
    is_system: true,
    content: `Crie uma estratégia simples de testes baseada nos riscos abaixo. Indique quais situações deveriam ser testadas primeiro e quais poderiam receber menor prioridade.

Explique o raciocínio utilizado.

Riscos: [liste os riscos]`,
  },

  // 08 Regressão e mudanças
  {
    code: 36,
    category: 'Regressão e mudanças',
    title: 'Criar checklist de regressão',
    is_system: true,
    content: `Crie um checklist de testes de regressão para a funcionalidade abaixo.

Considere a funcionalidade alterada e possíveis áreas que podem ser afetadas indiretamente.

Alteração: [descreva a alteração]`,
  },
  {
    code: 37,
    category: 'Regressão e mudanças',
    title: 'Identificar impactos de uma mudança',
    is_system: true,
    content: `Analise a mudança abaixo e identifique quais funcionalidades poderiam ser afetadas por ela.

Separe:
• impacto direto
• possíveis impactos indiretos

Mudança: [descreva a mudança]`,
  },
  {
    code: 38,
    category: 'Regressão e mudanças',
    title: 'Selecionar testes de regressão',
    is_system: true,
    content: `Tenho pouco tempo para testar a alteração abaixo. Sugira quais tipos de testes deveriam ser priorizados e explique os critérios utilizados.

Alteração: [descreva a alteração]`,
  },
  {
    code: 39,
    category: 'Regressão e mudanças',
    title: 'Comparar comportamento antes e depois',
    is_system: true,
    content: `Compare os comportamentos descritos abaixo antes e depois da alteração. Identifique diferenças e possíveis pontos que precisam ser investigados.

Antes: [descreva]
Depois: [descreva]`,
  },
  {
    code: 40,
    category: 'Regressão e mudanças',
    title: 'Checklist antes da publicação',
    is_system: true,
    content: `Crie um checklist simples para verificar se a funcionalidade abaixo está pronta para ser publicada.

Considere testes, erros conhecidos, requisitos, riscos, evidências e validações importantes.

Funcionalidade: [descreva a funcionalidade]`,
  },

  // 09 Documentação e comunicação
  {
    code: 41,
    category: 'Documentação e comunicação',
    title: 'Resumir resultados de testes',
    is_system: true,
    content: `Transforme as informações abaixo em um resumo objetivo dos resultados dos testes.

Destaque:
• o que foi testado
• principais resultados
• problemas encontrados
• riscos ou pendências

Informações: [cole as informações]`,
  },
  {
    code: 42,
    category: 'Documentação e comunicação',
    title: 'Comunicar um problema para a equipe',
    is_system: true,
    content: `Transforme as informações abaixo em uma mensagem clara e profissional para comunicar um problema de qualidade à equipe.

Não use linguagem acusatória. Concentre-se nos fatos, no impacto e no que precisa ser investigado.

Informações: [cole as informações]`,
  },
  {
    code: 43,
    category: 'Documentação e comunicação',
    title: 'Criar resumo para uma reunião',
    is_system: true,
    content: `Transforme os resultados de testes abaixo em um resumo curto para apresentação em uma reunião.

Organize em:
• realizado
• problemas encontrados
• riscos
• próximos passos

Resultados: [cole os resultados]`,
  },
  {
    code: 44,
    category: 'Documentação e comunicação',
    title: 'Transformar anotações em documentação',
    is_system: true,
    content: `Organize as anotações abaixo em uma documentação clara e estruturada para que outra pessoa consiga compreender o que foi testado e quais foram os resultados.

Não invente informações que não estejam nas anotações.

Anotações: [cole as anotações]`,
  },
  {
    code: 45,
    category: 'Documentação e comunicação',
    title: 'Explicar um problema de forma simples',
    is_system: true,
    content: `Explique o problema abaixo utilizando uma linguagem que possa ser compreendida por uma pessoa que não possui conhecimento técnico.

Preserve os fatos e não minimize o impacto do problema.

Problema: [descreva o problema]`,
  },

  // 10 IA como apoio ao trabalho de QA
  {
    code: 46,
    category: 'IA como apoio ao trabalho de QA',
    title: 'Revisar uma estratégia de testes',
    is_system: true,
    content: `Analise a estratégia de testes abaixo como um profissional experiente de QA.

Identifique pontos fortes, lacunas, riscos e perguntas que deveriam ser consideradas.

Não simplesmente concorde com a estratégia. Questione os pontos que precisam ser melhor avaliados.

Estratégia: [cole a estratégia]`,
  },
  {
    code: 47,
    category: 'IA como apoio ao trabalho de QA',
    title: 'Encontrar lacunas nos testes',
    is_system: true,
    content: `Analise os testes abaixo e identifique quais comportamentos importantes ainda não estão cobertos.

Considere cenários positivos, negativos, limites, exceções e riscos.

Testes existentes: [cole os testes]`,
  },
  {
    code: 48,
    category: 'IA como apoio ao trabalho de QA',
    title: 'Revisão crítica da resposta da IA',
    is_system: true,
    content: `Analise a resposta que você acabou de fornecer. Identifique possíveis erros, suposições, informações que não foram comprovadas e pontos que precisam ser validados por um profissional de QA.

Não considere sua resposta automaticamente correta.

Resposta anterior: [cole a resposta da IA]`,
  },
  {
    code: 49,
    category: 'IA como apoio ao trabalho de QA',
    title: 'Questionar uma decisão de teste',
    is_system: true,
    content: `Analise a decisão de teste abaixo e apresente argumentos que poderiam apoiar ou questionar essa decisão.

Considere requisitos, riscos, impacto para o usuário, tempo disponível e informações conhecidas.

Não escolha automaticamente um lado. Apresente os diferentes pontos para apoiar a tomada de decisão do profissional.

Decisão: [descreva a decisão]`,
  },
  {
    code: 50,
    category: 'IA como apoio ao trabalho de QA',
    title: 'Revisão completa de uma funcionalidade',
    is_system: true,
    content: `Atue como um profissional de QA e faça uma análise completa da funcionalidade abaixo.

Avalie:
1. requisitos
2. regras de negócio
3. cenários positivos
4. cenários negativos
5. casos extremos
6. dados de teste
7. riscos
8. possíveis impactos em outras funcionalidades
9. pontos que precisam de esclarecimento
10. sugestões de testes adicionais

Não invente informações. Quando algo não estiver definido, indique claramente que a informação está ausente.

Funcionalidade: [descreva a funcionalidade]`,
  },
];

const PLACEHOLDER_REGEX = /\[([^\[\]\r\n]+)\]/g;

function extractLinePrefixLabel(content: string, matchStart: number): string | null {
  const lineStart = content.lastIndexOf('\n', matchStart - 1) + 1;
  const beforeOnLine = content.slice(lineStart, matchStart).trim();
  const colonMatch = /^([^:]{1,50}):$/.exec(beforeOnLine);
  if (colonMatch) {
    return colonMatch[1].trim();
  }
  return null;
}

/**
 * Extrai variáveis entre `[colchetes]` de um prompt.
 * - Se houver um prefixo `Rótulo: [placeholder]` na linha (ex.: `Antes: [descreva]` e `Depois: [descreva]`),
 *   usa o rótulo da linha para diferenciar campos com o mesmo texto interno.
 * - Se a mesma variável inline `[nome_sistema]` aparecer mais de uma vez sem prefixos distintos,
 *   agrupa em um único campo que substitui todas as ocorrências correspondentes.
 */
export function extractPromptVariables(content: string): PromptVariable[] {
  const variables: PromptVariable[] = [];
  const byGroupKey = new Map<string, PromptVariable>();

  let occurrenceIndex = 0;
  for (const match of content.matchAll(PLACEHOLDER_REGEX)) {
    const inner = match[1].trim();
    if (!inner) {
      occurrenceIndex += 1;
      continue;
    }

    const matchStart = match.index ?? 0;
    const prefixLabel = extractLinePrefixLabel(content, matchStart);
    const groupKey = prefixLabel
      ? `${prefixLabel.toLowerCase()}::${inner.toLowerCase()}`
      : `inline::${inner.toLowerCase()}`;

    const existing = byGroupKey.get(groupKey);
    if (existing) {
      existing.occurrenceIndices.push(occurrenceIndex);
    } else {
      const variable: PromptVariable = {
        key: `${groupKey}#${variables.length}`,
        label: prefixLabel ?? inner,
        placeholder: inner,
        occurrenceIndices: [occurrenceIndex],
      };
      byGroupKey.set(groupKey, variable);
      variables.push(variable);
    }

    occurrenceIndex += 1;
  }

  return variables;
}

/**
 * Substitui as variáveis preenchidas no texto do prompt.
 * Variáveis cujo valor esteja em branco mantêm o `[colchete]` original.
 */
export function fillPromptTemplate(
  content: string,
  values: Readonly<Record<string, string>>
): string {
  const variables = extractPromptVariables(content);
  if (variables.length === 0) return content;

  const valueByOccurrence = new Map<number, string>();
  for (const variable of variables) {
    const rawValue = values[variable.key];
    if (rawValue !== undefined && rawValue.trim().length > 0) {
      for (const idx of variable.occurrenceIndices) {
        valueByOccurrence.set(idx, rawValue.trim());
      }
    }
  }

  let occurrenceIndex = 0;
  return content.replace(PLACEHOLDER_REGEX, (fullMatch) => {
    const replacement = valueByOccurrence.get(occurrenceIndex);
    occurrenceIndex += 1;
    return replacement !== undefined ? replacement : fullMatch;
  });
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function formatPromptCode(code: number | null): string {
  if (code === null || !Number.isFinite(code)) {
    return 'Personalizado';
  }
  return `#${String(code).padStart(2, '0')}`;
}

export function filterQaPrompts(
  prompts: readonly QaPromptRecord[],
  options: PromptFilterOptions
): QaPromptRecord[] {
  const normalizedQuery = normalizeText(options.search.trim());

  return prompts.filter((prompt) => {
    if (options.origin === 'favorites' && !options.favoriteIds.has(prompt.id)) {
      return false;
    }
    if (options.origin === 'system' && !prompt.is_system) {
      return false;
    }
    if (options.origin === 'custom' && prompt.is_system) {
      return false;
    }
    if (options.category && options.category !== 'ALL' && prompt.category !== options.category) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const codeLabel = prompt.code !== null ? `${prompt.code} #${String(prompt.code).padStart(2, '0')}` : '';
    const haystack = normalizeText(
      `${codeLabel} ${prompt.title} ${prompt.category} ${prompt.content}`
    );

    return haystack.includes(normalizedQuery);
  });
}

function escapeSqlLiteral(value: string): string {
  return value.replace(/'/g, "''");
}

export function buildQaPromptsSetupSql(): string {
  const valuesRows = DEFAULT_QA_PROMPTS.map(
    (p) =>
      `  (${p.code}, '${escapeSqlLiteral(p.title)}', '${escapeSqlLiteral(p.category)}', '${escapeSqlLiteral(p.content)}', true)`
  ).join(',\n');

  return `-- ============================================================================
-- QA Workbench — Biblioteca de Prompts QA (Tabelas, RLS e Seed dos 50 Prompts)
-- Execute este script no SQL Editor do Supabase Dashboard.
-- ============================================================================

create table if not exists public.qa_prompts (
  id uuid primary key default gen_random_uuid(),
  code integer,
  title text not null,
  category text not null,
  content text not null,
  is_system boolean not null default false,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists qa_prompts_system_code_uidx
  on public.qa_prompts (code)
  where code is not null and is_system = true;

create index if not exists qa_prompts_category_idx
  on public.qa_prompts (category);

create table if not exists public.qa_prompt_favorites (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  prompt_id uuid not null references public.qa_prompts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, prompt_id)
);

alter table public.qa_prompts enable row level security;
alter table public.qa_prompt_favorites enable row level security;

drop policy if exists "qa_prompts_select_authenticated" on public.qa_prompts;
create policy "qa_prompts_select_authenticated"
  on public.qa_prompts for select
  to authenticated
  using (true);

drop policy if exists "qa_prompts_insert_authenticated" on public.qa_prompts;
create policy "qa_prompts_insert_authenticated"
  on public.qa_prompts for insert
  to authenticated
  with check (true);

drop policy if exists "qa_prompts_update_authenticated" on public.qa_prompts;
create policy "qa_prompts_update_authenticated"
  on public.qa_prompts for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "qa_prompts_delete_authenticated" on public.qa_prompts;
create policy "qa_prompts_delete_authenticated"
  on public.qa_prompts for delete
  to authenticated
  using (true);

drop policy if exists "qa_prompt_favorites_select_own" on public.qa_prompt_favorites;
create policy "qa_prompt_favorites_select_own"
  on public.qa_prompt_favorites for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "qa_prompt_favorites_insert_own" on public.qa_prompt_favorites;
create policy "qa_prompt_favorites_insert_own"
  on public.qa_prompt_favorites for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "qa_prompt_favorites_delete_own" on public.qa_prompt_favorites;
create policy "qa_prompt_favorites_delete_own"
  on public.qa_prompt_favorites for delete
  to authenticated
  using (auth.uid() = user_id);

insert into public.qa_prompts (code, title, category, content, is_system)
values
${valuesRows}
on conflict (code) where code is not null and is_system = true
do nothing;
`;
}
