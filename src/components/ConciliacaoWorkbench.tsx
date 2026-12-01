'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  countNonEmptyLines,
  processReconciliation,
  SAMPLE_ANTES,
  SAMPLE_DEPOIS,
  type ParseErrorItem,
  type ReconciliationResult,
} from '@/lib/reconciliation';
import { SummarySection } from './SummarySection';
import { DetailedTable } from './DetailedTable';

const EMPTY_RESULT: ReconciliationResult = {
  rows: [],
  summary: {
    fpas: { antes: 0, depois: 0, variacao: 0 },
    rat: { antes: 0, depois: 0, variacao: 0 },
    terceiros: { antes: 0, depois: 0, variacao: 0 },
  },
  errors: [],
  counts: {
    total: 0,
    alterados: 0,
    semAlteracao: 0,
  },
};

function formatRecordCount(count: number): string {
  return count === 1 ? '1 registro' : `${count} registros`;
}

export function ConciliacaoWorkbench() {
  const [antesText, setAntesText] = useState('');
  const [depoisText, setDepoisText] = useState('');
  const [result, setResult] = useState<ReconciliationResult>(EMPTY_RESULT);
  const [hasProcessed, setHasProcessed] = useState(false);
  const [errors, setErrors] = useState<ParseErrorItem[]>([]);

  const antesCount = countNonEmptyLines(antesText);
  const depoisCount = countNonEmptyLines(depoisText);

  function executeProcessing(antes: string, depois: string) {
    const processed = processReconciliation(antes, depois);
    setErrors(processed.errors);

    if (processed.errors.length > 0) {
      setResult(EMPTY_RESULT);
      setHasProcessed(false);
      return;
    }

    setResult(processed);
    setHasProcessed(true);
  }

  function handleProcessar() {
    executeProcessing(antesText, depoisText);
  }

  function handleCarregarExemplo() {
    setAntesText(SAMPLE_ANTES);
    setDepoisText(SAMPLE_DEPOIS);
    executeProcessing(SAMPLE_ANTES, SAMPLE_DEPOIS);
  }

  function handleLimpar() {
    setAntesText('');
    setDepoisText('');
    setErrors([]);
    setResult(EMPTY_RESULT);
    setHasProcessed(false);
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-50/70 via-slate-50 to-slate-100/80 text-base text-slate-900">
      {/* Cabeçalho */}
      <header className="relative bg-slate-900 text-white shadow-lg overflow-hidden">
        {/* Efeito visual sutil de fundo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.16),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.14),transparent_45%)]"
        />
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="header-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="white" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#header-grid)" />
        </svg>

        <div className="relative max-w-[108rem] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Emblema / Ícone moderno */}
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 text-white shadow-md shadow-blue-500/25 ring-1 ring-white/20">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-6m4 6V7m4 10v-4M5 21h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Conciliação de Encargos
                </h1>
                <span className="hidden md:inline-flex items-center rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-medium text-blue-200 ring-1 ring-inset ring-blue-400/30">
                  FPAS • RAT • Terceiros
                </span>
              </div>
              <p className="text-sm sm:text-base text-slate-300 mt-1">
                Análise de divergências e alocação de centavos por funcionário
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
            <button
              type="button"
              onClick={handleCarregarExemplo}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 backdrop-blur-xs px-4 py-2 text-sm font-medium text-slate-100 hover:bg-white/20 hover:text-white transition-all cursor-pointer shadow-xs"
            >
              <svg className="h-4 w-4 text-cyan-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Carregar Exemplo
            </button>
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
              <strong className="font-semibold text-sky-950">Regra de Negócio Principal:</strong>{' '}
              Cole os dados no formato{' '}
              <code className="rounded-md bg-white/80 border border-sky-200 px-1.5 py-0.5 font-mono text-sm text-sky-900">
                Código | FPAS | RAT | Terceiros
              </code>{' '}
              (valores em formato brasileiro, ex: <code className="font-mono text-sm font-semibold">1.500,50</code>).
              Funcionários presentes no quadro <strong>ANTES</strong> e ausentes no quadro{' '}
              <strong>DEPOIS</strong> herdam automaticamente os valores originais (status{' '}
              <strong>Inalterado</strong>), garantindo a conciliação integral da folha.
            </div>
          </div>
        </div>

        {/* Dois Quadros Lado a Lado */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quadro: ANTES */}
          <div className="relative rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden flex flex-col transition-shadow focus-within:shadow-md focus-within:border-slate-300">
            <div className="h-1 bg-gradient-to-r from-slate-600 to-slate-400" />
            <div className="flex items-center justify-between bg-slate-50/90 border-b border-slate-200/80 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-200/80 text-slate-700">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-800 tracking-wide leading-none">
                    ANTES
                  </h2>
                  <span className="text-xs text-slate-500">Cenário original de comparação</span>
                </div>
              </div>
              <span className="rounded-full bg-slate-200/90 px-3 py-1 text-xs font-semibold text-slate-700">
                {formatRecordCount(antesCount)}
              </span>
            </div>
            <div className="p-4 flex-1 bg-white">
              <textarea
                value={antesText}
                onChange={(e) => setAntesText(e.target.value)}
                rows={9}
                spellCheck={false}
                placeholder={'1001 | 1500,50 | 120,00 | 85,25\n1002 | 2340,10 | 187,20 | 132,60'}
                aria-label="Dados do cenário ANTES"
                className="w-full h-full min-h-[220px] rounded-xl border border-slate-200 bg-slate-50/60 p-4 font-mono text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 resize-y transition-all"
              />
            </div>
          </div>

          {/* Quadro: DEPOIS */}
          <div className="relative rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden flex flex-col transition-shadow focus-within:shadow-md focus-within:border-blue-300">
            <div className="h-1 bg-gradient-to-r from-blue-600 to-cyan-500" />
            <div className="flex items-center justify-between bg-blue-50/40 border-b border-slate-200/80 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-800 tracking-wide leading-none">
                    DEPOIS
                  </h2>
                  <span className="text-xs text-slate-500">Novo cenário após recálculo</span>
                </div>
              </div>
              <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
                {formatRecordCount(depoisCount)}
              </span>
            </div>
            <div className="p-4 flex-1 bg-white">
              <textarea
                value={depoisText}
                onChange={(e) => setDepoisText(e.target.value)}
                rows={9}
                spellCheck={false}
                placeholder={'1001 | 1500,52 | 120,00 | 85,24\n1002 | 2340,10 | 187,20 | 132,60'}
                aria-label="Dados do cenário DEPOIS"
                className="w-full h-full min-h-[220px] rounded-xl border border-slate-200 bg-slate-50/60 p-4 font-mono text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 resize-y transition-all"
              />
            </div>
          </div>
        </section>

        {/* Botões Centralizados Abaixo dos Quadros */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
          <button
            type="button"
            onClick={handleProcessar}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-blue-600/25 hover:from-blue-700 hover:to-indigo-700 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer"
          >
            ⚙️ Processar Conciliação
          </button>

          <button
            type="button"
            onClick={handleLimpar}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-base font-semibold text-slate-700 shadow-xs hover:bg-slate-100 hover:border-slate-400 transition-all cursor-pointer"
          >
            🗑️ Limpar Dados
          </button>
        </div>

        {/* Quadro de Alerta Vermelho para Erros de Formatação */}
        {errors.length > 0 && (
          <div
            role="alert"
            className="rounded-2xl border border-red-300 bg-red-50/90 p-5 text-red-900 shadow-sm"
          >
            <div className="flex items-center gap-2.5 mb-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-100 text-red-700">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86l-7.5 13A1 1 0 003.65 18.5h16.7a1 1 0 00.86-1.5l-7.5-13a1 1 0 00-1.72 0z" />
                </svg>
              </span>
              <h3 className="text-base font-bold text-red-800">
                Erro de formatação encontrado ({errors.length}{' '}
                {errors.length === 1 ? 'ocorrência' : 'ocorrências'})
              </h3>
            </div>
            <p className="text-sm text-red-700 mb-3">
              Corrija as linhas abaixo para o formato{' '}
              <code className="font-mono bg-red-100 px-1.5 py-0.5 rounded">
                Código | FPAS | RAT | Terceiros
              </code>{' '}
              e processe novamente:
            </p>
            <ul className="space-y-1.5 text-sm font-mono">
              {errors.map((err, i) => (
                <li
                  key={`${err.cenario}-${err.linhaNumero}-${i}`}
                  className="rounded-lg bg-white border border-red-200 px-3.5 py-2 text-red-900 shadow-2xs"
                >
                  <span className="font-bold">
                    [{err.cenario} - Linha {err.linhaNumero}]
                  </span>{' '}
                  &quot;{err.conteudo}&quot; — {err.motivo}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Resumo Geral dos Totais */}
        <SummarySection summary={result.summary} />

        {/* Conciliação Detalhada por Funcionário ou Estado Inicial */}
        {hasProcessed ? (
          <DetailedTable rows={result.rows} counts={result.counts} />
        ) : (
          <section className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center shadow-2xs">
            <div className="mx-auto max-w-md space-y-3">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 text-blue-600 ring-1 ring-blue-200/70">
                <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18M7 6h10a2 2 0 012 2v8a2 2 0 01-2 2H7a2 2 0 01-2-2V8a2 2 0 012-2z" />
                </svg>
              </div>
              <h3 className="text-base font-bold text-slate-800">
                Pronto para conciliar seus encargos
              </h3>
              <p className="text-sm text-slate-500">
                Cole os registros nos quadros <strong>ANTES</strong> e <strong>DEPOIS</strong> e
                clique em <strong>Processar Conciliação</strong>, ou utilize o botão{' '}
                <strong>Carregar Exemplo</strong> no topo para visualizar uma demonstração.
              </p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
