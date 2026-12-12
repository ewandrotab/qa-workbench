import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';
import UserMenu from '@/components/UserMenu';

interface ToolCard {
  href: string;
  title: string;
  badge: string;
  description: string;
  highlights: string[];
  accentGradient: string;
  badgeClass: string;
  iconBgClass: string;
  icon: React.ReactNode;
}

const TOOLS: ToolCard[] = [
  {
    href: '/gerador-massa-dados',
    title: 'Gerador de Massa de Dados',
    badge: 'Pessoas • Empresas',
    description:
      'Gere dados brasileiros válidos para testes funcionais: nomes (masculino, feminino ou aleatório), CPF, PIS e CNPJ com dígitos verificadores.',
    highlights: [
      'CPF, PIS e CNPJ válidos pelas regras de dígito verificador',
      'Nomes brasileiros com filtro Masculino, Feminino ou Aleatório',
      'Botão de cópia individual em cada campo (com ou sem pontuação)',
    ],
    accentGradient: 'from-amber-500 to-orange-500',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200/80',
    iconBgClass: 'from-amber-500 to-orange-500 shadow-amber-500/25',
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2 3.6 3 8 3s8-1 8-3V7M4 7c0 2 3.6 3 8 3s8-1 8-3M4 7c0-2 3.6-3 8-3s8 1 8 3M4 12c0 2 3.6 3 8 3s8-1 8-3" />
      </svg>
    ),
  },
  {
    href: '/calculadora-afastamentos',
    title: 'Calculadora de Afastamentos',
    badge: 'Folha • Competência MM/AAAA',
    description:
      'Calcule múltiplos períodos de afastamento simultaneamente, decomponha os dias por competência em UTC e copie as tabelas prontas para o editor visual do Jira.',
    highlights: [
      'Cálculo exato em UTC (anos bissextos e virada de ano)',
      'Decomposição cronológica por competência (MM/AAAA)',
      'Cópia limpa compatível com Jira (ProseMirror)',
    ],
    accentGradient: 'from-indigo-600 to-violet-500',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    iconBgClass: 'from-indigo-600 to-violet-500 shadow-indigo-500/25',
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <rect x="3" y="4" width="18" height="18" rx="3" />
        <path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18M8 14h4m-4 4h8" />
      </svg>
    ),
  },
  {
    href: '/conciliacao-encargos',
    title: 'Conciliação de Encargos',
    badge: 'FPAS • RAT • Terceiros',
    description:
      'Compare encargos trabalhistas e previdenciários por código de funcionário entre os cenários Antes e Depois, identificando variações e alocação de centavos.',
    highlights: [
      'Herança automática de funcionários ausentes no Depois',
      'Totais consolidados com cálculo de Variação em R$',
      'Tabela detalhada com filtros por alteração',
    ],
    accentGradient: 'from-blue-600 to-cyan-500',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200/80',
    iconBgClass: 'from-blue-600 to-cyan-500 shadow-blue-500/25',
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-6m4 6V7m4 10v-4M5 21h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    href: '/confere-folha',
    title: 'Confere Folha',
    badge: 'Folha de Pagamento',
    description:
      'Do evento ao resultado. Selecione o evento, informe as variáveis e confira cada etapa do cálculo com precisão contábil em BigInt.',
    highlights: [
      '7 eventos de folha ordenados por código numérico',
      'Cálculo exato em centavos (half-away-from-zero no final)',
      'Exportação em Markdown formatado para o Jira',
    ],
    accentGradient: 'from-emerald-600 to-teal-500',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    iconBgClass: 'from-emerald-600 to-teal-500 shadow-emerald-500/25',
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    href: '/biblioteca-prompts',
    title: 'Biblioteca de Prompts QA',
    badge: 'IA Generativa • Supabase',
    description:
      'Catálogo compartilhado com 50 modelos prontos para análise de requisitos, cenários, BDD, bugs e riscos, além de cadastro de prompts personalizados.',
    highlights: [
      '50 prompts estruturados em 10 categorias de Qualidade de Software',
      'Preenchimento interativo de variáveis entre [colchetes] antes de copiar',
      'Busca, favoritos por usuário e cadastro compartilhado no Supabase',
    ],
    accentGradient: 'from-violet-600 to-fuchsia-500',
    badgeClass: 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200/80',
    iconBgClass: 'from-violet-600 to-fuchsia-500 shadow-fuchsia-500/25',
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
      </svg>
    ),
  },
  {
    href: '/biblioteca-sql',
    title: 'Biblioteca SQL',
    badge: 'SQL Server • Supabase',
    description:
      'Cadastre, organize e reutilize comandos SQL do dia a dia de QA para SQL Server, folha de pagamento e eSocial com busca, categorias e favoritos.',
    highlights: [
      'Destaque de sintaxe SQL com numeração de linhas e cópia limpa',
      'Busca sem acentos por nome, descrição, categoria, tags e SQL',
      'Gestão completa de categorias, favoritos e persistência no Supabase',
    ],
    accentGradient: 'from-sky-500 to-blue-600',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200/80',
    iconBgClass: 'from-sky-500 to-blue-600 shadow-sky-500/25',
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <ellipse cx="12" cy="5" rx="8" ry="3" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3" />
      </svg>
    ),
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-50/80 via-slate-50 to-slate-100 text-slate-900">
      {/* Cabeçalho Portal */}
      <header className="relative bg-slate-900 text-white shadow-lg overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.18),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(99,102,241,0.18),transparent_45%)]"
        />
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="portal-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="white" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#portal-grid)" />
        </svg>

        <div className="relative max-w-[108rem] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 via-indigo-500 to-cyan-400 text-white shadow-lg shadow-blue-500/25 ring-1 ring-white/20">
                <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h4a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 14a2 2 0 012-2h4a2 2 0 012 2v4a2 2 0 01-2 2h-4a2 2 0 01-2-2v-4z" />
                </svg>
              </div>
              <div>
                <span className="inline-flex items-center rounded-full bg-blue-500/15 px-3 py-0.5 text-xs font-semibold text-blue-200 ring-1 ring-inset ring-blue-400/30 mb-2">
                  Suite de Ferramentas • QA &amp; Folha de Pagamento
                </span>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  QA Workbench
                </h1>
                <p className="text-sm sm:text-base text-slate-300 mt-1.5 max-w-2xl">
                  Selecione abaixo a ferramenta desejada para análise, conferência e testes funcionais de folha de pagamento.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 self-start sm:self-center">
              <ThemeToggle />
              <UserMenu />
            </div>
          </div>
        </div>
      </header>

      {/* Grid de Cards de Ferramentas */}
      <main className="flex-1 w-full max-w-[108rem] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Ferramentas Disponíveis
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Todas as operações são executadas localmente no navegador com acesso autenticado.
            </p>
          </div>
          <span className="hidden sm:inline-flex items-center rounded-full bg-slate-200/80 px-3 py-1 text-xs font-semibold text-slate-700">
            {TOOLS.length} ferramentas ativas
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {TOOLS.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="group relative flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:border-slate-300 overflow-hidden"
            >
              <div
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${tool.accentGradient}`}
              />

              <div>
                <div className="flex items-start justify-between gap-3 mb-3 pt-0.5">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${tool.iconBgClass} text-white shadow-sm`}
                  >
                    {tool.icon}
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tool.badgeClass}`}
                  >
                    {tool.badge}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                  {tool.title}
                </h3>
                <p className="mt-1.5 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                  {tool.description}
                </p>

                <ul className="mt-3.5 space-y-1.5 border-t border-slate-100 pt-3">
                  {tool.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs text-slate-700 leading-snug"
                    >
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                        <svg className="h-2.5 w-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-blue-600 group-hover:text-blue-700">
                <span>Abrir ferramenta</span>
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
