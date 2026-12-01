import {
  formatBRL,
  formatVariacaoBRL,
  type ReconciliationSummary,
  type CategoryTotal,
} from '@/lib/reconciliation';

interface SummarySectionProps {
  summary: ReconciliationSummary;
}

interface SummaryCardProps {
  title: string;
  subtitle: string;
  data: CategoryTotal;
  accentClass: string;
  icon: React.ReactNode;
}

function getVariacaoStyles(tone: 'positive' | 'negative' | 'zero'): {
  text: string;
  badge: string;
} {
  if (tone === 'positive') {
    return {
      text: 'text-emerald-700',
      badge: 'bg-emerald-50 border-emerald-200/80 text-emerald-700',
    };
  }
  if (tone === 'negative') {
    return {
      text: 'text-red-700',
      badge: 'bg-red-50 border-red-200/80 text-red-700',
    };
  }
  return {
    text: 'text-slate-600',
    badge: 'bg-slate-100 border-slate-200 text-slate-600',
  };
}

function SummaryCard({
  title,
  subtitle,
  data,
  accentClass,
  icon,
}: SummaryCardProps) {
  const variacao = formatVariacaoBRL(data.variacao);
  const styles = getVariacaoStyles(variacao.tone);

  return (
    <div className="group relative rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md hover:border-slate-300 overflow-hidden">
      <div className={`absolute inset-x-0 top-0 h-1 ${accentClass}`} />

      <div className="flex items-start justify-between gap-3 mb-4 pt-1">
        <div>
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
          {icon}
        </div>
      </div>

      <div className="space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-4 rounded-lg bg-slate-50 px-3 py-2">
          <span className="text-slate-500 font-medium">Antes</span>
          <span className="font-mono font-semibold tabular-nums text-slate-800">
            {formatBRL(data.antes)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-lg bg-slate-50 px-3 py-2">
          <span className="text-slate-500 font-medium">Depois</span>
          <span className="font-mono font-semibold tabular-nums text-slate-800">
            {formatBRL(data.depois)}
          </span>
        </div>

        <div
          className={`flex items-center justify-between gap-4 rounded-xl border px-3.5 py-2.5 mt-3 ${styles.badge}`}
        >
          <span className="font-semibold">Variação</span>
          <span className={`font-mono font-bold text-base tabular-nums ${styles.text}`}>
            {variacao.text}
          </span>
        </div>
      </div>
    </div>
  );
}

export function SummarySection({ summary }: SummarySectionProps) {
  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
      <div className="relative bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 px-6 py-4 overflow-hidden">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 h-full w-64 text-white/10"
          viewBox="0 0 200 80"
          fill="none"
        >
          <circle cx="165" cy="15" r="45" stroke="currentColor" strokeWidth="18" />
          <circle cx="195" cy="70" r="30" stroke="currentColor" strokeWidth="12" />
        </svg>

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-lg font-bold text-white tracking-tight">
            🎯 Resumo Geral dos Totais
          </h2>
          <span className="text-xs font-medium text-blue-100 bg-white/15 backdrop-blur-xs px-3 py-1 rounded-full self-start sm:self-auto">
            Consolidado em Reais (R$)
          </span>
        </div>
      </div>

      <div className="p-6 bg-gradient-to-b from-slate-50/80 to-white">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <SummaryCard
            title="Total FPAS"
            subtitle="Fundo da Previdência e Assistência Social"
            data={summary.fpas}
            accentClass="bg-gradient-to-r from-blue-600 to-indigo-500"
            icon={
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 21h18M4 18h16M6 18V9m4 9V9m4 9V9m4 9V9M3 9l9-5 9 5" />
              </svg>
            }
          />
          <SummaryCard
            title="Total RAT"
            subtitle="Riscos Ambientais do Trabalho"
            data={summary.rat}
            accentClass="bg-gradient-to-r from-cyan-500 to-blue-500"
            icon={
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 12.5l1.8 1.8 3.7-3.8" />
              </svg>
            }
          />
          <SummaryCard
            title="Total Terceiros"
            subtitle="Outras Entidades (Sistema S / FNDE / INCRA)"
            data={summary.terceiros}
            accentClass="bg-gradient-to-r from-indigo-500 to-violet-500"
            icon={
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 19v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1" />
                <circle cx="9.5" cy="7" r="3" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 19v-1a4 4 0 00-3-3.87M16.5 4.13a3 3 0 010 5.74" />
              </svg>
            }
          />
        </div>
      </div>
    </section>
  );
}
