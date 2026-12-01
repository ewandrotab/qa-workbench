'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  EVENTOS_FOLHA,
  calcularEventoFolha,
  type ConfereFolhaCalculationResult,
  type EventoFolhaDef,
} from '@/lib/confereFolha';

async function copyPlainTextToClipboard(text: string): Promise<boolean> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback abaixo
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function ConfereFolhaWorkbench() {
  const [selectedEvento, setSelectedEvento] = useState<EventoFolhaDef | null>(
    null
  );
  const [values, setValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ConfereFolhaCalculationResult | null>(
    null
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [isDirtyAfterCalc, setIsDirtyAfterCalc] = useState(false);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>(
    'idle'
  );

  function handleSelectEvento(evento: EventoFolhaDef) {
    setSelectedEvento(evento);
    // Estado inicial: todos os campos iniciam completamente vazios
    setValues({});
    setResult(null);
    setErrors([]);
    setIsDirtyAfterCalc(false);
    setCopyStatus('idle');
  }

  function handleBackToSelection() {
    setSelectedEvento(null);
    setValues({});
    setResult(null);
    setErrors([]);
    setIsDirtyAfterCalc(false);
    setCopyStatus('idle');
  }

  function handleFieldChange(key: string, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors([]);
    setCopyStatus('idle');
    if (result !== null) {
      setIsDirtyAfterCalc(true);
    }
  }

  function handleConferirCalculo() {
    if (!selectedEvento) return;
    const { result: calcResult, errors: calcErrors } = calcularEventoFolha(
      selectedEvento,
      values
    );
    setErrors(calcErrors);
    setResult(calcResult);
    setIsDirtyAfterCalc(false);
    setCopyStatus('idle');
  }

  function handleCarregarExemplo() {
    if (!selectedEvento) return;
    const exemplo = { ...selectedEvento.exemplo };
    setValues(exemplo);
    const { result: calcResult, errors: calcErrors } = calcularEventoFolha(
      selectedEvento,
      exemplo
    );
    setErrors(calcErrors);
    setResult(calcResult);
    setIsDirtyAfterCalc(false);
    setCopyStatus('idle');
  }

  function handleLimpar() {
    setValues({});
    setResult(null);
    setErrors([]);
    setIsDirtyAfterCalc(false);
    setCopyStatus('idle');
  }

  async function handleCopyJira(text: string) {
    const ok = await copyPlainTextToClipboard(text);
    setCopyStatus(ok ? 'copied' : 'error');
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-50/60 via-slate-50 to-slate-100/80 text-base text-slate-900">
      {/* Cabeçalho */}
      <header className="relative bg-slate-900 text-white shadow-lg overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.16),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.14),transparent_45%)]"
        />
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="confere-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="white" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#confere-grid)" />
        </svg>

        <div className="relative max-w-[108rem] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/25 ring-1 ring-white/20">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Confere Folha
                </h1>
                <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-200 ring-1 ring-inset ring-emerald-400/30">
                  Folha de Pagamento
                </span>
              </div>
              <p className="text-sm sm:text-base font-medium text-emerald-300 mt-0.5">
                Do evento ao resultado.
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                Selecione o evento, informe as variáveis e confira cada etapa do cálculo.
              </p>
            </div>
          </div>

          <div className="flex items-center">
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

      <main className="flex-1 w-full max-w-[108rem] mx-auto px-4 sm:px-6 lg:px-8 py-7">
        {!selectedEvento ? (
          /* Tela Inicial: Seleção por Cards */
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Eventos Disponíveis
                </h2>
                <p className="text-sm text-slate-500">
                  Ordenados em ordem crescente pelo código do evento
                </p>
              </div>
              <span className="inline-flex items-center rounded-full bg-slate-200/80 px-3 py-1 text-xs font-semibold text-slate-700 self-start sm:self-auto">
                {EVENTOS_FOLHA.length} eventos
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {EVENTOS_FOLHA.map((evento) => {
                const isInfo = evento.tipo === 'informative';
                return (
                  <button
                    key={evento.codigo}
                    type="button"
                    onClick={() => handleSelectEvento(evento)}
                    className="group relative text-left rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:border-emerald-300 cursor-pointer overflow-hidden flex flex-col justify-between"
                  >
                    <div
                      className={`absolute inset-x-0 top-0 h-1 ${
                        isInfo
                          ? 'bg-gradient-to-r from-sky-500 to-cyan-500'
                          : 'bg-gradient-to-r from-emerald-600 to-teal-500'
                      }`}
                    />
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-3 pt-1">
                        <span className="inline-flex items-center rounded-lg bg-slate-900 px-3 py-1 font-mono text-sm font-bold text-white">
                          {evento.codigo}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                            isInfo
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {isInfo ? 'Informativo' : 'Cálculo'}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                        {evento.nome}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                        {evento.resumo}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-sm font-semibold text-emerald-700">
                      <span>{isInfo ? 'Ver instrução' : 'Calcular evento'}</span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          /* Tela de Cálculo */
          <div className="space-y-6">
            {/* Barra Superior */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
              <button
                type="button"
                onClick={handleBackToSelection}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer self-start sm:self-auto"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
                Voltar para a seleção de eventos
              </button>

              <span className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-1.5 text-sm font-semibold text-white self-start sm:self-auto">
                <span className="font-mono text-emerald-400">
                  {selectedEvento.codigo}
                </span>
                <span>—</span>
                <span>{selectedEvento.nome}</span>
              </span>
            </div>

            {selectedEvento.tipo === 'informative' ? (
              /* Evento Informativo (99189) */
              <section className="rounded-2xl border border-sky-200 bg-white shadow-sm overflow-hidden">
                <div className="bg-gradient-to-r from-sky-700 to-cyan-600 px-6 py-4 text-white">
                  <h2 className="text-lg font-bold">
                    Evento Informativo — {selectedEvento.codigo} — {selectedEvento.nome}
                  </h2>
                </div>
                <div className="p-6 space-y-5">
                  <div className="rounded-xl border border-sky-200 bg-sky-50 px-5 py-4 text-sky-950 text-base leading-relaxed">
                    {selectedEvento.textoInformativo}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyJira(selectedEvento.textoInformativo ?? '')
                      }
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 hover:from-blue-700 hover:to-indigo-700 transition-all cursor-pointer"
                    >
                      Copiar demonstração para o Jira
                    </button>

                    {copyStatus === 'copied' && (
                      <span className="text-sm font-medium text-emerald-700">
                        Frase copiada para a área de transferência!
                      </span>
                    )}
                    {copyStatus === 'error' && (
                      <span className="text-sm font-medium text-red-700">
                        Não foi possível copiar para a área de transferência.
                      </span>
                    )}
                  </div>
                </div>
              </section>
            ) : (
              /* Eventos de Cálculo (2 colunas no desktop) */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Coluna Esquerda: Formulário Variáveis do Evento */}
                <section className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
                  <div className="border-b border-slate-200 bg-slate-50/90 px-6 py-4">
                    <h2 className="text-lg font-bold text-slate-900">
                      Variáveis do Evento
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Preencha todos os campos e clique em Conferir cálculo
                    </p>
                  </div>

                  <div className="p-6 space-y-4">
                    {selectedEvento.fields.map((field) => (
                      <div key={field.key}>
                        <label
                          htmlFor={`field-${field.key}`}
                          className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                          {field.label}
                        </label>
                        <div className="relative">
                          {field.type === 'currency' && (
                            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                              R$
                            </span>
                          )}
                          <input
                            id={`field-${field.key}`}
                            type="text"
                            inputMode="decimal"
                            value={values[field.key] ?? ''}
                            onChange={(e) =>
                              handleFieldChange(field.key, e.target.value)
                            }
                            placeholder={field.placeholder}
                            className={`w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2.5 pr-4 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/10 ${
                              field.type === 'currency' ? 'pl-10' : 'pl-3.5'
                            }`}
                          />
                        </div>
                      </div>
                    ))}

                    {/* Erros de validação */}
                    {errors.length > 0 && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 space-y-1"
                      >
                        {errors.map((err, i) => (
                          <p key={i} className="font-medium">
                            • {err}
                          </p>
                        ))}
                      </div>
                    )}

                    {/* Botões de Ação */}
                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={handleConferirCalculo}
                        className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 hover:from-emerald-700 hover:to-teal-700 transition-all cursor-pointer"
                      >
                        Conferir cálculo
                      </button>

                      <button
                        type="button"
                        onClick={handleCarregarExemplo}
                        className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        Carregar exemplo
                      </button>

                      <button
                        type="button"
                        onClick={handleLimpar}
                        className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        Limpar
                      </button>
                    </div>
                  </div>
                </section>

                {/* Coluna Direita: Resultado e Demonstração */}
                <div className="lg:col-span-7 space-y-6">
                  {isDirtyAfterCalc && (
                    <div
                      role="status"
                      className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm font-medium text-amber-900 shadow-xs"
                    >
                      As variáveis foram alteradas. Clique novamente em{' '}
                      <strong>Conferir cálculo</strong> para atualizar o resultado e habilitar a cópia para o Jira.
                    </div>
                  )}

                  {result ? (
                    <>
                      {/* Card Resultado do Cálculo */}
                      <section className="rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
                        <div className="bg-gradient-to-r from-emerald-700 to-teal-600 px-6 py-4 text-white">
                          <h2 className="text-lg font-bold">
                            Resultado do Cálculo
                          </h2>
                        </div>
                        <div className="p-6 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-5 py-4">
                            <span className="text-sm font-semibold text-slate-600">
                              {selectedEvento.codigo} — {selectedEvento.nome}
                            </span>
                            <span
                              className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums ${
                                result.negativo
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                              }`}
                            >
                              {result.resultadoFormatado}
                            </span>
                          </div>

                          {result.negativo && selectedEvento.codigo === 152 && (
                            <div
                              role="alert"
                              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
                            >
                              Atenção: a dedução do evento 99189 superou o valor proporcional calculado, resultando em valor negativo ({result.resultadoFormatado}).
                            </div>
                          )}
                        </div>
                      </section>

                      {/* Card Demonstração do Cálculo */}
                      <section className="rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-6 py-4">
                          <div>
                            <h2 className="text-lg font-bold text-slate-900">
                              Demonstração do Cálculo
                            </h2>
                            <p className="text-xs text-slate-500">
                              Etapas com precisão contábil (arredondamento apenas no resultado final)
                            </p>
                          </div>

                          {!isDirtyAfterCalc && (
                            <button
                              type="button"
                              onClick={() => handleCopyJira(result.jiraMarkdown)}
                              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700 transition-all cursor-pointer self-start sm:self-auto"
                            >
                              Copiar demonstração para o Jira
                            </button>
                          )}
                        </div>

                        <div className="p-6 space-y-5">
                          <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                              Fórmula
                            </h3>
                            <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-sm text-slate-800">
                              {selectedEvento.formula}
                            </p>
                          </div>

                          <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                              Aplicação
                            </h3>
                            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 font-mono text-sm text-slate-800 space-y-1.5">
                              <p>{result.aplicacaoLinhas[0]}</p>
                              <p>{result.aplicacaoLinhas[1]}</p>
                              <p className="font-bold text-emerald-700 pt-1 border-t border-slate-200">
                                {result.aplicacaoLinhas[2]}
                              </p>
                            </div>
                          </div>

                          {copyStatus === 'copied' && (
                            <div
                              role="status"
                              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800"
                            >
                              Demonstração copiada em Markdown para o Jira!
                            </div>
                          )}
                          {copyStatus === 'error' && (
                            <div
                              role="alert"
                              className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-800"
                            >
                              Não foi possível copiar para a área de transferência.
                            </div>
                          )}
                        </div>
                      </section>
                    </>
                  ) : (
                    <section className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-14 text-center">
                      <div className="mx-auto max-w-md space-y-2.5">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
                          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m-6 4h6m-6 4h4M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" />
                          </svg>
                        </div>
                        <h3 className="text-base font-bold text-slate-800">
                          Aguardando conferência
                        </h3>
                        <p className="text-sm text-slate-500">
                          Preencha as variáveis do evento ao lado e clique em{' '}
                          <strong>Conferir cálculo</strong>, ou use{' '}
                          <strong>Carregar exemplo</strong> para testar os valores oficiais.
                        </p>
                      </div>
                    </section>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
