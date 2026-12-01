'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  calcularAfastamentos,
  SAMPLE_AFASTAMENTOS,
  type AfastamentoInput,
  type AfastamentoResult,
  type AfastamentoValidationError,
} from '@/lib/afastamentos';
import {
  copyTableForJira,
  type JiraCopyOutcome,
  type JiraTableSpec,
} from '@/lib/jiraClipboard';

function createEmptyPeriod(id: string): AfastamentoInput {
  return { id, inicio: '', retorno: '' };
}

type CopyFeedbackState =
  | { status: 'idle' }
  | { status: 'rich'; text: string }
  | { status: 'plain'; text: string }
  | { status: 'error'; text: string };

function mapOutcomeToFeedback(outcome: JiraCopyOutcome): CopyFeedbackState {
  if (!outcome.ok) {
    return {
      status: 'error',
      text: 'Não foi possível copiar para a área de transferência neste navegador.',
    };
  }
  if (outcome.mode === 'plain') {
    return {
      status: 'plain',
      text: 'Copiado apenas como texto simples (tabulado). A formatação de tabela pode se perder ao colar.',
    };
  }
  return {
    status: 'rich',
    text: 'Tabela copiada! Cole diretamente no editor visual do Jira.',
  };
}

function CopyFeedbackBanner({ feedback }: { feedback: CopyFeedbackState }) {
  if (feedback.status === 'idle') return null;

  const toneClass =
    feedback.status === 'rich'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : feedback.status === 'plain'
        ? 'border-amber-200 bg-amber-50 text-amber-900'
        : 'border-red-200 bg-red-50 text-red-800';

  return (
    <div
      role="status"
      className={`mt-3 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-medium ${toneClass}`}
    >
      {feedback.text}
    </div>
  );
}

export function CalculadoraAfastamentos() {
  const [nextId, setNextId] = useState(2);
  const [periodos, setPeriodos] = useState<AfastamentoInput[]>([
    createEmptyPeriod('1'),
  ]);
  const [result, setResult] = useState<AfastamentoResult | null>(null);
  const [errors, setErrors] = useState<AfastamentoValidationError[]>([]);
  const [wasInvalidated, setWasInvalidated] = useState(false);

  const [periodosCopyFeedback, setPeriodosCopyFeedback] =
    useState<CopyFeedbackState>({ status: 'idle' });
  const [competenciasCopyFeedback, setCompetenciasCopyFeedback] =
    useState<CopyFeedbackState>({ status: 'idle' });

  function invalidateResultIfNeeded() {
    if (result !== null) {
      setResult(null);
      setWasInvalidated(true);
    }
    setPeriodosCopyFeedback({ status: 'idle' });
    setCompetenciasCopyFeedback({ status: 'idle' });
  }

  function handleAddPeriodo() {
    const id = String(nextId);
    setNextId((n) => n + 1);
    setPeriodos((prev) => [...prev, createEmptyPeriod(id)]);
    setErrors([]);
    invalidateResultIfNeeded();
  }

  function handleRemovePeriodo(idToRemove: string) {
    setPeriodos((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((p) => p.id !== idToRemove);
    });
    setErrors([]);
    invalidateResultIfNeeded();
  }

  function handleChangeDate(
    id: string,
    field: 'inicio' | 'retorno',
    value: string
  ) {
    setPeriodos((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
    setErrors([]);
    invalidateResultIfNeeded();
  }

  function runCalculation(inputs: AfastamentoInput[]) {
    const { result: calcResult, errors: calcErrors } =
      calcularAfastamentos(inputs);

    setErrors(calcErrors);
    setResult(calcResult);
    setWasInvalidated(false);
    setPeriodosCopyFeedback({ status: 'idle' });
    setCompetenciasCopyFeedback({ status: 'idle' });
  }

  function handleGerarTabela() {
    runCalculation(periodos);
  }

  function handleCarregarExemplo() {
    const sampleInputs: AfastamentoInput[] = SAMPLE_AFASTAMENTOS.map(
      (item, index) => ({
        id: String(index + 1),
        ...item,
      })
    );
    setNextId(sampleInputs.length + 1);
    setPeriodos(sampleInputs);
    runCalculation(sampleInputs);
  }

  function handleLimpar() {
    setNextId(2);
    setPeriodos([createEmptyPeriod('1')]);
    setResult(null);
    setErrors([]);
    setWasInvalidated(false);
    setPeriodosCopyFeedback({ status: 'idle' });
    setCompetenciasCopyFeedback({ status: 'idle' });
  }

  async function handleCopyPeriodos() {
    if (!result) return;

    const spec: JiraTableSpec = {
      headers: [
        'Período',
        'Início do afastamento',
        'Retorno do afastamento',
        'Dias afastados',
      ],
      rows: [
        ...result.periodos.map((p) => [
          { text: `Período ${p.numero}` },
          { text: p.inicioFormatado },
          { text: p.retornoFormatado },
          { text: String(p.dias) },
        ]),
        [
          { text: 'Total', bold: true },
          { text: '' },
          { text: '' },
          { text: String(result.totalDias), bold: true },
        ],
      ],
    };

    const outcome = await copyTableForJira(spec);
    setPeriodosCopyFeedback(mapOutcomeToFeedback(outcome));
  }

  async function handleCopyCompetencias() {
    if (!result) return;

    const spec: JiraTableSpec = {
      headers: ['Competência', 'Dias afastados'],
      rows: [
        ...result.competencias.map((c) => [
          { text: c.competencia },
          { text: String(c.dias) },
        ]),
        [
          { text: 'Total', bold: true },
          { text: String(result.totalDias), bold: true },
        ],
      ],
    };

    const outcome = await copyTableForJira(spec);
    setCompetenciasCopyFeedback(mapOutcomeToFeedback(outcome));
  }

  const invalidPeriodNumbers = new Set(errors.map((e) => e.periodoNumero));

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-50/70 via-slate-50 to-slate-100/80 text-base text-slate-900">
      {/* Cabeçalho */}
      <header className="relative bg-slate-900 text-white shadow-lg overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(129,140,248,0.18),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(56,189,248,0.14),transparent_45%)]"
        />
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="afastamentos-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="white" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#afastamentos-grid)" />
        </svg>

        <div className="relative max-w-[108rem] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-500 text-white shadow-md shadow-indigo-500/25 ring-1 ring-white/20">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="3" />
                <path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18M8 14h4m-4 4h8" />
              </svg>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Calculadora de Afastamentos
                </h1>
                <span className="hidden md:inline-flex items-center rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-medium text-indigo-200 ring-1 ring-inset ring-indigo-400/30">
                  Testes de Folha • Competência MM/AAAA
                </span>
              </div>
              <p className="text-sm sm:text-base text-slate-300 mt-1">
                Cálculo de dias afastados, decomposição por competência e cópia direta para o Jira
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 backdrop-blur-xs px-4 py-2 text-sm font-medium text-slate-100 hover:bg-white/20 hover:text-white transition-all"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Ferramentas
            </Link>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 w-full max-w-[108rem] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-7">
        {/* Banner Informativo */}
        <div className="rounded-2xl border border-sky-200/90 bg-gradient-to-r from-sky-50 via-blue-50/70 to-indigo-50/50 px-5 py-4 text-sky-950 shadow-xs">
          <div className="flex items-start gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 ring-1 ring-sky-200 mt-0.5">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="9" />
                <path strokeLinecap="round" d="M12 11v5M12 8h.01" />
              </svg>
            </div>
            <div className="text-sm sm:text-base leading-relaxed">
              <strong className="font-semibold">Regra de Contagem:</strong>{' '}
              Os dias afastados são calculados em dias corridos como{' '}
              <code className="rounded-md bg-white/80 border border-sky-200 px-1.5 py-0.5 font-mono text-sm">
                Retorno − Início
              </code>{' '}
              (inclui o dia de início e conta até o dia anterior ao retorno), com decomposição mensal exata em{' '}
              <strong>MM/AAAA</strong> considerando anos bissextos.
            </div>
          </div>
        </div>

        {/* Card de Entrada de Períodos */}
        <section className="rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-6 py-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Períodos de Afastamento
              </h2>
              <p className="text-sm text-slate-500">
                Informe as datas de início e retorno para cada período
              </p>
            </div>
            <span className="rounded-full bg-indigo-50 border border-indigo-200/70 px-3 py-1 text-xs font-semibold text-indigo-700 self-start sm:self-auto">
              {periodos.length === 1
                ? '1 período informado'
                : `${periodos.length} períodos informados`}
            </span>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            {periodos.map((item, idx) => {
              const numero = idx + 1;
              const hasError = invalidPeriodNumbers.has(numero);

              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    hasError
                      ? 'border-red-300 bg-red-50/50'
                      : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                  }`}
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                    <div className="md:col-span-2 flex items-center justify-between md:justify-start">
                      <span
                        className={`inline-flex items-center rounded-lg px-3 py-1.5 text-sm font-bold ${
                          hasError
                            ? 'bg-red-100 text-red-800'
                            : 'bg-slate-200/80 text-slate-800'
                        }`}
                      >
                        Período {numero}
                      </span>
                    </div>

                    <div className="md:col-span-4">
                      <label
                        htmlFor={`inicio-${item.id}`}
                        className="block text-sm font-medium text-slate-700 mb-1.5"
                      >
                        Início do afastamento
                      </label>
                      <input
                        id={`inicio-${item.id}`}
                        type="date"
                        value={item.inicio}
                        onChange={(e) =>
                          handleChangeDate(item.id, 'inicio', e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                      />
                    </div>

                    <div className="md:col-span-4">
                      <label
                        htmlFor={`retorno-${item.id}`}
                        className="block text-sm font-medium text-slate-700 mb-1.5"
                      >
                        Retorno do afastamento
                      </label>
                      <input
                        id={`retorno-${item.id}`}
                        type="date"
                        value={item.retorno}
                        onChange={(e) =>
                          handleChangeDate(item.id, 'retorno', e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                      />
                    </div>

                    <div className="md:col-span-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemovePeriodo(item.id)}
                        disabled={periodos.length <= 1}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-red-50 hover:border-red-200 hover:text-red-700 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                        title={
                          periodos.length <= 1
                            ? 'É necessário manter ao menos 1 período'
                            : `Remover Período ${numero}`
                        }
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Barra de Ações */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleAddPeriodo}
                  className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
                >
                  + Adicionar período
                </button>

                <button
                  type="button"
                  onClick={handleCarregarExemplo}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Carregar exemplo
                </button>

                <button
                  type="button"
                  onClick={handleLimpar}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Limpar
                </button>
              </div>

              <button
                type="button"
                onClick={handleGerarTabela}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-2.5 text-sm sm:text-base font-semibold text-white shadow-lg shadow-blue-600/20 hover:from-blue-700 hover:to-indigo-700 transition-all cursor-pointer"
              >
                Gerar tabela
              </button>
            </div>
          </div>
        </section>

        {/* Alerta de Validação */}
        {errors.length > 0 && (
          <div
            role="alert"
            className="rounded-2xl border border-red-300 bg-red-50/90 p-5 text-red-900 shadow-sm"
          >
            <h3 className="text-base font-bold text-red-800 mb-2">
              Corrija os períodos abaixo antes de gerar as tabelas:
            </h3>
            <ul className="space-y-1.5 text-sm">
              {errors.map((err) => (
                <li
                  key={err.periodoNumero}
                  className="rounded-lg bg-white border border-red-200 px-3.5 py-2 text-red-900 font-medium"
                >
                  {err.mensagem}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Aviso de Invalidação Automática */}
        {wasInvalidated && errors.length === 0 && (
          <div
            role="status"
            className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm font-medium text-amber-900 shadow-2xs"
          >
            Os períodos foram alterados após o último cálculo. Clique em{' '}
            <strong>Gerar tabela</strong> para recalcular os resultados atualizados.
          </div>
        )}

        {/* Tabelas de Resultado (2 Cards Separados) */}
        {result && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Card 1: Tabela de Períodos */}
            <section className="xl:col-span-7 rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-blue-700 to-indigo-600 px-6 py-4 text-white">
                <div>
                  <h2 className="text-lg font-bold">Tabela de Períodos</h2>
                  <p className="text-xs text-blue-100">
                    Detalhamento individual em dias corridos
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyPeriodos}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/15 backdrop-blur-xs px-4 py-2 text-sm font-semibold text-white hover:bg-white/25 transition-all cursor-pointer self-start sm:self-auto"
                >
                  Copiar tabela para o Jira
                </button>
              </div>

              <div className="p-5">
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-100/80 text-slate-700 font-semibold">
                        <th className="px-4 py-3 whitespace-nowrap">Período</th>
                        <th className="px-4 py-3 whitespace-nowrap">Início do afastamento</th>
                        <th className="px-4 py-3 whitespace-nowrap">Retorno do afastamento</th>
                        <th className="px-4 py-3 whitespace-nowrap text-right">Dias afastados</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.periodos.map((p) => (
                        <tr key={p.numero} className="hover:bg-blue-50/40">
                          <td className="px-4 py-3 whitespace-nowrap font-semibold text-slate-900">
                            Período {p.numero}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap font-mono tabular-nums text-slate-700">
                            {p.inicioFormatado}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap font-mono tabular-nums text-slate-700">
                            {p.retornoFormatado}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-right font-mono font-semibold tabular-nums text-slate-900">
                            {p.dias}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-100/90 border-t-2 border-slate-200 font-bold text-slate-900">
                        <td className="px-4 py-3 whitespace-nowrap">Total</td>
                        <td className="px-4 py-3 whitespace-nowrap" />
                        <td className="px-4 py-3 whitespace-nowrap" />
                        <td className="px-4 py-3 whitespace-nowrap text-right font-mono tabular-nums text-blue-700">
                          {result.totalDias}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <CopyFeedbackBanner feedback={periodosCopyFeedback} />
              </div>
            </section>

            {/* Card 2: Tabela de Dias Afastados por Competência */}
            <section className="xl:col-span-5 rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-indigo-700 to-cyan-600 px-6 py-4 text-white">
                <div>
                  <h2 className="text-lg font-bold">
                    Dias Afastados por Competência
                  </h2>
                  <p className="text-xs text-indigo-100">
                    Decomposição mensal (MM/AAAA) em ordem cronológica
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCompetencias}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/15 backdrop-blur-xs px-4 py-2 text-sm font-semibold text-white hover:bg-white/25 transition-all cursor-pointer self-start sm:self-auto"
                >
                  Copiar tabela para o Jira
                </button>
              </div>

              <div className="p-5">
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-100/80 text-slate-700 font-semibold">
                        <th className="px-4 py-3 whitespace-nowrap">Competência</th>
                        <th className="px-4 py-3 whitespace-nowrap text-right">Dias afastados</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.competencias.length === 0 ? (
                        <tr>
                          <td
                            colSpan={2}
                            className="px-4 py-6 text-center text-slate-500"
                          >
                            Nenhuma competência com dias afastados (&gt; 0).
                          </td>
                        </tr>
                      ) : (
                        result.competencias.map((comp) => (
                          <tr key={comp.competencia} className="hover:bg-blue-50/40">
                            <td className="px-4 py-3 whitespace-nowrap font-mono font-semibold text-slate-900">
                              {comp.competencia}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-right font-mono font-semibold tabular-nums text-slate-900">
                              {comp.dias}
                            </td>
                          </tr>
                        ))
                      )}
                      <tr className="bg-slate-100/90 border-t-2 border-slate-200 font-bold text-slate-900">
                        <td className="px-4 py-3 whitespace-nowrap">Total</td>
                        <td className="px-4 py-3 whitespace-nowrap text-right font-mono tabular-nums text-indigo-700">
                          {result.totalDias}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <CopyFeedbackBanner feedback={competenciasCopyFeedback} />
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
