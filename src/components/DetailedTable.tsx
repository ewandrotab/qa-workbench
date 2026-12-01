'use client';

import { useState } from 'react';
import {
  formatBRL,
  formatVariacaoBRL,
  type ReconciliationRow,
  type ReconciliationStatus,
} from '@/lib/reconciliation';

export type TableFilter = 'Todos' | 'Com Alteração' | 'Sem Alteração';

interface DetailedTableProps {
  rows: ReconciliationRow[];
  counts: {
    total: number;
    alterados: number;
    semAlteracao: number;
  };
}

function getVariacaoTextClass(tone: 'positive' | 'negative' | 'zero'): string {
  if (tone === 'positive') return 'text-emerald-600 font-semibold';
  if (tone === 'negative') return 'text-red-600 font-semibold';
  return 'text-slate-400';
}

function StatusBadge({ status }: { status: ReconciliationStatus }) {
  if (status === 'Alterado') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 border border-amber-200/90">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Alterado
      </span>
    );
  }
  if (status === 'Inalterado') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 border border-slate-200">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
        Inalterado
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 border border-emerald-200/90">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      Igual
    </span>
  );
}

export function DetailedTable({ rows, counts }: DetailedTableProps) {
  const [filter, setFilter] = useState<TableFilter>('Todos');

  const filteredRows = rows.filter((row) => {
    if (filter === 'Com Alteração') return row.status === 'Alterado';
    if (filter === 'Sem Alteração') {
      return row.status === 'Inalterado' || row.status === 'Igual';
    }
    return true;
  });

  const filterButtons: { label: TableFilter; count: number }[] = [
    { label: 'Todos', count: counts.total },
    { label: 'Com Alteração', count: counts.alterados },
    { label: 'Sem Alteração', count: counts.semAlteracao },
  ];

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 bg-slate-50/80 px-6 py-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Conciliação Detalhada por Funcionário
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Exibindo <strong className="font-semibold text-slate-700">{filteredRows.length}</strong> de{' '}
            <strong className="font-semibold text-slate-700">{counts.total}</strong> funcionários unificados
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1 self-start sm:self-auto">
          {filterButtons.map((btn) => {
            const active = filter === btn.label;
            return (
              <button
                key={btn.label}
                type="button"
                onClick={() => setFilter(btn.label)}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-blue-700 shadow-xs ring-1 ring-slate-200/80 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {btn.label}{' '}
                <span
                  className={`ml-1 rounded-full px-1.5 py-0.5 text-xs ${
                    active ? 'bg-blue-50 text-blue-700' : 'bg-slate-200/70 text-slate-600'
                  }`}
                >
                  {btn.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-700 font-semibold">
              <th className="px-3.5 py-3.5 whitespace-nowrap">#</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap">Cód. Func</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap text-right">FPAS (Antes)</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap text-right">FPAS (Depois)</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap text-right">Variação FPAS</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap text-right">RAT (Antes)</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap text-right">RAT (Depois)</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap text-right">Variação RAT</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap text-right">Terceiros (Antes)</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap text-right">Terceiros (Depois)</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap text-right">Variação Terceiros</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={12}
                  className="px-6 py-12 text-center text-slate-500 whitespace-nowrap"
                >
                  Nenhum funcionário encontrado para o filtro selecionado.
                </td>
              </tr>
            ) : (
              filteredRows.map((row, idx) => {
                const varFpas = formatVariacaoBRL(row.variacaoFpas);
                const varRat = formatVariacaoBRL(row.variacaoRat);
                const varTerc = formatVariacaoBRL(row.variacaoTerceiros);

                return (
                  <tr
                    key={row.codigo}
                    className="odd:bg-white even:bg-slate-50/40 hover:bg-blue-50/50 transition-colors"
                  >
                    <td className="px-3.5 py-3 whitespace-nowrap text-slate-400 font-mono tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap font-bold text-slate-900 font-mono">
                      {row.codigo}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-right font-mono tabular-nums text-slate-700">
                      {formatBRL(row.fpasAntes)}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-right font-mono tabular-nums text-slate-700">
                      {formatBRL(row.fpasDepois)}
                    </td>
                    <td
                      className={`px-3.5 py-3 whitespace-nowrap text-right font-mono tabular-nums ${getVariacaoTextClass(varFpas.tone)}`}
                    >
                      {varFpas.text}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-right font-mono tabular-nums text-slate-700">
                      {formatBRL(row.ratAntes)}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-right font-mono tabular-nums text-slate-700">
                      {formatBRL(row.ratDepois)}
                    </td>
                    <td
                      className={`px-3.5 py-3 whitespace-nowrap text-right font-mono tabular-nums ${getVariacaoTextClass(varRat.tone)}`}
                    >
                      {varRat.text}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-right font-mono tabular-nums text-slate-700">
                      {formatBRL(row.terceirosAntes)}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-right font-mono tabular-nums text-slate-700">
                      {formatBRL(row.terceirosDepois)}
                    </td>
                    <td
                      className={`px-3.5 py-3 whitespace-nowrap text-right font-mono tabular-nums ${getVariacaoTextClass(varTerc.tone)}`}
                    >
                      {varTerc.text}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-center">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
