'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  Database,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import UserMenu from '@/components/UserMenu';
import {
  DEFAULT_PROMPT_CATEGORIES,
  DEFAULT_QA_PROMPTS,
  buildQaPromptsSetupSql,
  extractPromptVariables,
  fillPromptTemplate,
  filterQaPrompts,
  formatPromptCode,
  type PromptOriginFilter,
  type QaPromptRecord,
} from '@/lib/qaPrompts';

const CUSTOM_CATEGORY_VALUE = '__CUSTOM_CATEGORY__';

async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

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

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = error.code ?? '';
  const msg = (error.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('relation "public.qa_prompts" does not exist') ||
    msg.includes('relation "qa_prompts" does not exist')
  );
}

/** Renderiza o texto do prompt destacando trechos entre `[colchetes]`. */
function HighlightedPromptContent({ content }: { content: string }) {
  const parts = content.split(/(\[[^\[\]\r\n]+\])/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('[') && part.endsWith(']')) {
          return (
            <span
              key={idx}
              className="rounded bg-cyan-400/15 px-1 py-0.5 text-cyan-300 ring-1 ring-inset ring-cyan-400/30 font-semibold"
            >
              {part}
            </span>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </>
  );
}

export function PromptsWorkbench() {
  const [prompts, setPrompts] = useState<QaPromptRecord[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => new Set());
  const [loading, setLoading] = useState(true);
  const [needsTableSetup, setNeedsTableSetup] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Filtros e busca
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [originFilter, setOriginFilter] = useState<PromptOriginFilter>('all');

  // Feedback de cópia
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  // Modal de Preencher Variáveis
  const [fillTarget, setFillTarget] = useState<QaPromptRecord | null>(null);
  const [fillValues, setFillValues] = useState<Record<string, string>>({});
  const [copiedFilled, setCopiedFilled] = useState(false);

  // Modal de Criar / Editar Prompt
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<QaPromptRecord | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategorySelect, setFormCategorySelect] = useState<string>(
    DEFAULT_PROMPT_CATEGORIES[0]
  );
  const [formCustomCategory, setFormCustomCategory] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [savingForm, setSavingForm] = useState(false);

  // Modal de Exclusão
  const [deleteTarget, setDeleteTarget] = useState<QaPromptRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPromptsFromDb = useCallback(async () => {
    try {
      const supabase = createClient();

      const { data: promptRows, error: promptsError } = await supabase
        .from('qa_prompts')
        .select('*')
        .order('code', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: false });

      if (promptsError) {
        if (isMissingTableError(promptsError)) {
          return {
            needsSetup: true,
            prompts: [] as QaPromptRecord[],
            favorites: new Set<string>(),
            error: null as string | null,
          };
        }
        return {
          needsSetup: false,
          prompts: [] as QaPromptRecord[],
          favorites: new Set<string>(),
          error: `Erro ao carregar prompts: ${promptsError.message}`,
        };
      }

      const { data: favRows, error: favError } = await supabase
        .from('qa_prompt_favorites')
        .select('prompt_id');

      const favorites =
        !favError && favRows
          ? new Set(favRows.map((row) => String(row.prompt_id)))
          : new Set<string>();

      return {
        needsSetup: false,
        prompts: (promptRows ?? []) as QaPromptRecord[],
        favorites,
        error: null as string | null,
      };
    } catch {
      return {
        needsSetup: false,
        prompts: [] as QaPromptRecord[],
        favorites: new Set<string>(),
        error: 'Não foi possível conectar ao Supabase. Verifique suas variáveis de ambiente.',
      };
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    setLoading(true);
    setErrorBanner(null);
    const result = await fetchPromptsFromDb();
    setNeedsTableSetup(result.needsSetup);
    if (result.error) {
      setErrorBanner(result.error);
    } else {
      setPrompts(result.prompts);
      setFavoriteIds(result.favorites);
    }
    setLoading(false);
  }, [fetchPromptsFromDb]);

  useEffect(() => {
    let active = true;
    void fetchPromptsFromDb().then((result) => {
      if (!active) return;
      setNeedsTableSetup(result.needsSetup);
      if (result.error) {
        setErrorBanner(result.error);
      } else {
        setPrompts(result.prompts);
        setFavoriteIds(result.favorites);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchPromptsFromDb]);

  const allCategories = useMemo(() => {
    const set = new Set<string>(DEFAULT_PROMPT_CATEGORIES);
    for (const p of prompts) {
      if (p.category.trim()) {
        set.add(p.category.trim());
      }
    }
    return Array.from(set);
  }, [prompts]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of prompts) {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    }
    return counts;
  }, [prompts]);

  const filteredPrompts = useMemo(
    () =>
      filterQaPrompts(prompts, {
        search,
        category: selectedCategory,
        origin: originFilter,
        favoriteIds,
      }),
    [prompts, search, selectedCategory, originFilter, favoriteIds]
  );

  const systemCount = useMemo(
    () => prompts.filter((p) => p.is_system).length,
    [prompts]
  );
  const customCount = prompts.length - systemCount;

  async function handleCopyRawPrompt(prompt: QaPromptRecord) {
    const ok = await copyToClipboard(prompt.content);
    if (ok) {
      setCopiedId(prompt.id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === prompt.id ? null : curr));
      }, 1800);
    }
  }

  async function handleCopySetupSql() {
    const ok = await copyToClipboard(buildQaPromptsSetupSql());
    if (ok) {
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2200);
    }
  }

  async function handleSeedDefaultPrompts() {
    setSeeding(true);
    setErrorBanner(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('qa_prompts').insert(
        DEFAULT_QA_PROMPTS.map((item) => ({
          code: item.code,
          title: item.title,
          category: item.category,
          content: item.content,
          is_system: true,
        }))
      );

      if (error) {
        setErrorBanner(`Não foi possível importar os prompts iniciais: ${error.message}`);
        return;
      }

      await handleRefresh();
    } finally {
      setSeeding(false);
    }
  }

  async function handleToggleFavorite(promptId: string) {
    const isFav = favoriteIds.has(promptId);

    // Atualização otimista
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (isFav) {
        next.delete(promptId);
      } else {
        next.add(promptId);
      }
      return next;
    });

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      if (isFav) {
        const { error } = await supabase
          .from('qa_prompt_favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('prompt_id', promptId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('qa_prompt_favorites')
          .insert({ user_id: user.id, prompt_id: promptId });
        if (error) throw error;
      }
    } catch {
      // Reverte em caso de falha
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (isFav) {
          next.add(promptId);
        } else {
          next.delete(promptId);
        }
        return next;
      });
    }
  }

  function openCreateModal() {
    setEditingPrompt(null);
    setFormTitle('');
    setFormCategorySelect(
      selectedCategory !== 'ALL' ? selectedCategory : DEFAULT_PROMPT_CATEGORIES[0]
    );
    setFormCustomCategory('');
    setFormContent('');
    setFormError(null);
    setIsFormOpen(true);
  }

  function openEditModal(prompt: QaPromptRecord) {
    setEditingPrompt(prompt);
    setFormTitle(prompt.title);
    if (allCategories.includes(prompt.category)) {
      setFormCategorySelect(prompt.category);
      setFormCustomCategory('');
    } else {
      setFormCategorySelect(CUSTOM_CATEGORY_VALUE);
      setFormCustomCategory(prompt.category);
    }
    setFormContent(prompt.content);
    setFormError(null);
    setIsFormOpen(true);
  }

  async function handleSavePrompt(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmedTitle = formTitle.trim();
    const resolvedCategory =
      formCategorySelect === CUSTOM_CATEGORY_VALUE
        ? formCustomCategory.trim()
        : formCategorySelect.trim();
    const trimmedContent = formContent.trim();

    if (!trimmedTitle) {
      setFormError('Informe um título para o prompt.');
      return;
    }
    if (!resolvedCategory) {
      setFormError('Selecione ou digite uma categoria.');
      return;
    }
    if (!trimmedContent) {
      setFormError('Informe o texto do prompt.');
      return;
    }

    setSavingForm(true);
    try {
      const supabase = createClient();

      if (editingPrompt) {
        const { data, error } = await supabase
          .from('qa_prompts')
          .update({
            title: trimmedTitle,
            category: resolvedCategory,
            content: trimmedContent,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingPrompt.id)
          .select('*')
          .single();

        if (error) {
          setFormError(error.message);
          return;
        }

        if (data) {
          setPrompts((prev) =>
            prev.map((item) => (item.id === editingPrompt.id ? (data as QaPromptRecord) : item))
          );
        }
      } else {
        const { data, error } = await supabase
          .from('qa_prompts')
          .insert({
            code: null,
            title: trimmedTitle,
            category: resolvedCategory,
            content: trimmedContent,
            is_system: false,
          })
          .select('*')
          .single();

        if (error) {
          setFormError(error.message);
          return;
        }

        if (data) {
          setPrompts((prev) => [data as QaPromptRecord, ...prev]);
        }
      }

      setIsFormOpen(false);
      setEditingPrompt(null);
    } catch {
      setFormError('Ocorreu um erro inesperado ao salvar o prompt.');
    } finally {
      setSavingForm(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorBanner(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('qa_prompts')
        .delete()
        .eq('id', deleteTarget.id);

      if (error) {
        setErrorBanner(`Não foi possível excluir o prompt: ${error.message}`);
        return;
      }

      const removedId = deleteTarget.id;
      setPrompts((prev) => prev.filter((item) => item.id !== removedId));
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        next.delete(removedId);
        return next;
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  function openFillModal(prompt: QaPromptRecord) {
    setFillTarget(prompt);
    setFillValues({});
    setCopiedFilled(false);
  }

  const fillTargetVariables = useMemo(
    () => (fillTarget ? extractPromptVariables(fillTarget.content) : []),
    [fillTarget]
  );

  const filledPreviewText = useMemo(
    () => (fillTarget ? fillPromptTemplate(fillTarget.content, fillValues) : ''),
    [fillTarget, fillValues]
  );

  const detectedFormVariables = useMemo(
    () => extractPromptVariables(formContent),
    [formContent]
  );

  async function handleCopyFilledPrompt() {
    const ok = await copyToClipboard(filledPreviewText);
    if (ok) {
      setCopiedFilled(true);
      setTimeout(() => setCopiedFilled(false), 2000);
    }
  }

  function clearFilters() {
    setSearch('');
    setSelectedCategory('ALL');
    setOriginFilter('all');
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-fuchsia-50/60 via-slate-50 to-slate-100/80 text-base text-slate-900">
      {/* Cabeçalho */}
      <header className="relative bg-slate-900 text-white shadow-lg overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(217,70,239,0.20),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(99,102,241,0.18),transparent_45%)]"
        />
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="prompts-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="white" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#prompts-grid)" />
        </svg>

        <div className="relative max-w-[108rem] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white shadow-md shadow-fuchsia-500/25 ring-1 ring-white/20">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Biblioteca de Prompts QA
                </h1>
                <span className="hidden md:inline-flex items-center rounded-full bg-fuchsia-500/15 px-2.5 py-0.5 text-xs font-semibold text-fuchsia-200 ring-1 ring-inset ring-fuchsia-400/30">
                  IA Generativa • Supabase
                </span>
              </div>
              <p className="text-sm sm:text-base text-slate-300 mt-1">
                Catálogo compartilhado de prompts para análise de requisitos, cenários, BDD, bugs e riscos
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!needsTableSetup && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-fuchsia-500/20 hover:from-violet-500 hover:to-fuchsia-500 transition-all cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Novo Prompt
              </button>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 backdrop-blur-xs px-4 py-2 text-sm font-medium text-slate-100 hover:bg-white/20 hover:text-white transition-all"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Ferramentas
            </Link>
            <UserMenu />
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 w-full max-w-[108rem] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        {errorBanner && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 shadow-xs"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-red-500 hover:text-red-700 cursor-pointer"
              aria-label="Fechar alerta"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Estado 1: Tabela ainda não criada no Supabase */}
        {needsTableSetup ? (
          <div className="rounded-2xl border border-violet-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                <Database className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Configuração inicial da tabela no Supabase
                </h2>
                <p className="mt-1 text-sm sm:text-base text-slate-600">
                  A tabela <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">public.qa_prompts</code> ainda não foi encontrada no seu banco de dados. Execute o script de migração uma única vez no <strong>SQL Editor</strong> do Supabase para criar as tabelas, políticas RLS e cadastrar automaticamente os <strong>50 prompts do PDF</strong>.
                </p>
              </div>
            </div>

            <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-700 bg-slate-50 rounded-xl p-4 border border-slate-200/80">
              <li>
                Clique em <strong>Copiar Script SQL Completo</strong> abaixo (ou abra o arquivo{' '}
                <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-slate-200">
                  supabase/migrations/20261209_qa_prompts.sql
                </code>
                ).
              </li>
              <li>
                No painel do Supabase, acesse <strong>SQL Editor → New query</strong>, cole o conteúdo e clique em <strong>Run</strong>.
              </li>
              <li>
                Volte aqui e clique em <strong>Verificar novamente</strong>.
              </li>
            </ol>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopySetupSql}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 transition-colors cursor-pointer"
              >
                {copiedSql ? (
                  <>
                    <Check className="h-4 w-4" />
                    Script SQL copiado!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copiar Script SQL Completo (Tabelas + 50 Prompts)
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleRefresh()}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Verificar novamente
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Barra de Busca e Filtros */}
            <section className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                {/* Input de Busca */}
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar por título, palavra-chave, categoria ou número (#01 a #50)..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/60 pl-10 pr-9 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      aria-label="Limpar busca"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Filtros rápidos de origem / favoritos */}
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setOriginFilter('all')}
                    className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      originFilter === 'all'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Todos ({prompts.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOriginFilter('favorites')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      originFilter === 'favorites'
                        ? 'bg-white text-amber-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${
                        originFilter === 'favorites'
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-amber-500'
                      }`}
                    />
                    Favoritos ({favoriteIds.size})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOriginFilter('system')}
                    className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      originFilter === 'system'
                        ? 'bg-white text-violet-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    E-book IA ({systemCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOriginFilter('custom')}
                    className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      originFilter === 'custom'
                        ? 'bg-white text-emerald-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Personalizados ({customCount})
                  </button>
                </div>
              </div>

              {/* Chips de Categorias */}
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className={`rounded-full px-3 py-1 text-xs font-semibold border transition-all cursor-pointer ${
                    selectedCategory === 'ALL'
                      ? 'border-violet-600 bg-violet-600 text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Todas as categorias ({prompts.length})
                </button>
                {allCategories.map((category) => {
                  const count = categoryCounts.get(category) ?? 0;
                  if (count === 0 && !DEFAULT_PROMPT_CATEGORIES.includes(category)) {
                    return null;
                  }
                  const active = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() =>
                        setSelectedCategory((curr) => (curr === category ? 'ALL' : category))
                      }
                      className={`rounded-full px-3 py-1 text-xs font-semibold border transition-all cursor-pointer ${
                        active
                          ? 'border-violet-600 bg-violet-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-violet-300 hover:bg-violet-50/50'
                      }`}
                    >
                      {category} ({count})
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Contagem de resultados + Ação de atualizar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600">
                {loading ? (
                  'Carregando prompts do banco de dados...'
                ) : (
                  <>
                    Exibindo <strong className="text-slate-900">{filteredPrompts.length}</strong> de{' '}
                    <strong className="text-slate-900">{prompts.length}</strong> prompts
                  </>
                )}
              </p>

              <div className="flex items-center gap-2">
                {(search || selectedCategory !== 'ALL' || originFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-xs font-semibold text-violet-700 hover:text-violet-900 underline cursor-pointer"
                  >
                    Limpar filtros
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleRefresh()}
                  disabled={loading}
                  title="Recarregar do banco"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  Atualizar
                </button>
              </div>
            </div>

            {/* Lista de Cards */}
            {loading ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-64 rounded-2xl border border-slate-200 bg-white p-6 animate-pulse space-y-4"
                  >
                    <div className="h-5 w-1/3 rounded bg-slate-200" />
                    <div className="h-6 w-2/3 rounded bg-slate-200" />
                    <div className="h-32 w-full rounded-xl bg-slate-100" />
                  </div>
                ))}
              </div>
            ) : prompts.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 text-center shadow-xs space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                  <BookOpen className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Nenhum prompt cadastrado no banco ainda
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 max-w-xl mx-auto">
                    Importe agora mesmo os 50 prompts oficiais do documento{' '}
                    <em>50 Prompts para QA com Inteligência Artificial</em> ou cadastre um novo prompt manualmente.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleSeedDefaultPrompts}
                    disabled={seeding}
                    className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 disabled:opacity-60 cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4" />
                    {seeding ? 'Importando 50 prompts...' : 'Importar 50 Prompts do PDF'}
                  </button>
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Cadastrar manualmente
                  </button>
                </div>
              </div>
            ) : filteredPrompts.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs space-y-3">
                <p className="text-base font-semibold text-slate-800">
                  Nenhum prompt encontrado para os filtros selecionados.
                </p>
                <p className="text-sm text-slate-500">
                  Tente buscar por outro termo ou limpe os filtros ativos.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {filteredPrompts.map((prompt) => {
                  const isFav = favoriteIds.has(prompt.id);
                  const isCopied = copiedId === prompt.id;
                  const variables = extractPromptVariables(prompt.content);

                  return (
                    <article
                      key={prompt.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md hover:border-slate-300 transition-all"
                    >
                      <div>
                        {/* Topo do Card: Badges + Favorito */}
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-bold ${
                                prompt.is_system
                                  ? 'bg-violet-600 text-white'
                                  : 'bg-emerald-600 text-white'
                              }`}
                            >
                              {formatPromptCode(prompt.code)}
                            </span>
                            <span className="inline-flex items-center rounded-full border border-violet-200/80 bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-800">
                              {prompt.category}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleToggleFavorite(prompt.id)}
                            title={isFav ? 'Remover dos favoritos' : 'Marcar como favorito'}
                            aria-label={isFav ? 'Remover dos favoritos' : 'Marcar como favorito'}
                            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                              isFav
                                ? 'border-amber-300 bg-amber-50 text-amber-500'
                                : 'border-slate-200 bg-white text-slate-400 hover:text-amber-500 hover:border-amber-200'
                            }`}
                          >
                            <Star className={`h-4 w-4 ${isFav ? 'fill-amber-400' : ''}`} />
                          </button>
                        </div>

                        {/* Título */}
                        <h3 className="text-lg font-bold text-slate-900 mb-3">
                          {prompt.title}
                        </h3>

                        {/* Bloco escuro de código do prompt (inspirado no visual do PDF) */}
                        <div className="rounded-xl bg-slate-900 border-l-4 border-violet-500 p-4 text-xs sm:text-sm font-mono text-slate-100 whitespace-pre-wrap leading-relaxed overflow-x-auto">
                          <HighlightedPromptContent content={prompt.content} />
                        </div>
                      </div>

                      {/* Ações do Card */}
                      <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {variables.length > 0 && (
                            <button
                              type="button"
                              onClick={() => openFillModal(prompt)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-violet-700 transition-colors cursor-pointer"
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5" />
                              Preencher e Copiar ({variables.length})
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => void handleCopyRawPrompt(prompt)}
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                              isCopied
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Copiado!
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Copiar modelo
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(prompt)}
                            title="Editar prompt"
                            aria-label={`Editar ${prompt.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(prompt)}
                            title="Excluir prompt"
                            aria-label={`Excluir ${prompt.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Nota da Regra de Ouro do PDF */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-900 text-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-fuchsia-300">
                  Regra de Ouro • QA &amp; Inteligência Artificial
                </p>
                <p className="text-sm text-slate-300">
                  Não aceite automaticamente a resposta da IA. Utilize os prompts como ponto de partida — a análise de contexto, avaliação de riscos e decisão de qualidade continuam sendo responsabilidade humana.
                </p>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Modal 1: Preencher Variáveis entre [colchetes] e Copiar */}
      {fillTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fill-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6"
        >
          <div className="flex flex-col w-full max-w-6xl h-[88vh] max-h-[92vh] rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 bg-slate-50 shrink-0">
              <div>
                <span className="text-xs font-bold text-violet-700">
                  {formatPromptCode(fillTarget.code)} • {fillTarget.category}
                </span>
                <h2 id="fill-modal-title" className="text-lg sm:text-xl font-bold text-slate-900">
                  {fillTarget.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFillTarget(null)}
                aria-label="Fechar janela"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 min-h-0 p-6 overflow-y-auto lg:overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
                <div className="flex flex-col space-y-4 lg:overflow-y-auto lg:pr-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Dados para preenchimento
                    </span>
                    {Object.values(fillValues).some((v) => v.trim().length > 0) && (
                      <button
                        type="button"
                        onClick={() => setFillValues({})}
                        className="text-xs font-semibold text-violet-700 hover:text-violet-900 cursor-pointer"
                      >
                        Limpar campos
                      </button>
                    )}
                  </div>

                  {fillTargetVariables.map((variable) => (
                    <div
                      key={variable.key}
                      className={
                        fillTargetVariables.length === 1 ? 'flex-1 flex flex-col' : ''
                      }
                    >
                      <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                        {variable.label}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ([{variable.placeholder}])
                        </span>
                      </label>
                      <textarea
                        rows={fillTargetVariables.length === 1 ? 14 : 6}
                        value={fillValues[variable.key] ?? ''}
                        onChange={(e) =>
                          setFillValues((prev) => ({
                            ...prev,
                            [variable.key]: e.target.value,
                          }))
                        }
                        placeholder={`Substituir [${variable.placeholder}]...`}
                        className={`w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 resize-y ${
                          fillTargetVariables.length === 1 ? 'flex-1 min-h-[16rem]' : 'min-h-[9rem]'
                        }`}
                      />
                    </div>
                  ))}
                </div>

                <div className="flex flex-col min-h-[18rem] lg:min-h-0 h-full">
                  <div className="flex items-center justify-between mb-2 shrink-0">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Pré-visualização do prompt final
                    </span>
                  </div>
                  <div className="flex-1 rounded-xl bg-slate-900 border-l-4 border-violet-500 p-5 text-xs sm:text-sm font-mono text-slate-100 whitespace-pre-wrap leading-relaxed overflow-y-auto">
                    <HighlightedPromptContent content={filledPreviewText} />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4 shrink-0">
              <button
                type="button"
                onClick={() => setFillTarget(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => void handleCopyFilledPrompt()}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors cursor-pointer ${
                  copiedFilled
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-violet-600 hover:bg-violet-700'
                }`}
              >
                {copiedFilled ? (
                  <>
                    <Check className="h-4 w-4" />
                    Prompt copiado!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copiar prompt preenchido
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Cadastrar / Editar Prompt */}
      {isFormOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="form-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto"
        >
          <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-8">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 bg-slate-50">
              <h2 id="form-modal-title" className="text-lg font-bold text-slate-900">
                {editingPrompt ? 'Editar Prompt' : 'Cadastrar Novo Prompt'}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                aria-label="Fechar janela"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSavePrompt} className="p-6 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="prompt-title"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Título
                </label>
                <input
                  id="prompt-title"
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex.: Validar cálculos de rescisão trabalhista"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="prompt-category"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Categoria
                </label>
                <select
                  id="prompt-category"
                  value={formCategorySelect}
                  onChange={(e) => setFormCategorySelect(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                >
                  {allCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value={CUSTOM_CATEGORY_VALUE}>+ Nova categoria personalizada...</option>
                </select>

                {formCategorySelect === CUSTOM_CATEGORY_VALUE && (
                  <input
                    type="text"
                    required
                    value={formCustomCategory}
                    onChange={(e) => setFormCustomCategory(e.target.value)}
                    placeholder="Digite o nome da nova categoria"
                    className="mt-2.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  />
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="prompt-content"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Conteúdo do Prompt
                  </label>
                  {detectedFormVariables.length > 0 && (
                    <span className="text-xs font-semibold text-violet-700">
                      {detectedFormVariables.length} variável(is) detectada(s)
                    </span>
                  )}
                </div>
                <textarea
                  id="prompt-content"
                  rows={7}
                  required
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  placeholder={
                    'Analise a regra de folha abaixo e crie cenários de teste.\n\nRegra: [descreva a regra]'
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                />
                <p className="mt-1.5 text-xs text-slate-500">
                  Dica: use <code className="font-mono text-violet-700">[colchetes]</code> para criar campos preenchíveis antes da cópia (ex.:{' '}
                  <code className="font-mono">Requisito: [cole o requisito aqui]</code>).
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 disabled:opacity-60 cursor-pointer"
                >
                  {savingForm
                    ? 'Salvando...'
                    : editingPrompt
                      ? 'Salvar alterações'
                      : 'Cadastrar prompt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Confirmação de Exclusão */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h2 id="delete-modal-title" className="text-lg font-bold text-slate-900">
                  Excluir prompt?
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Tem certeza de que deseja remover{' '}
                  <strong className="text-slate-900">{deleteTarget.title}</strong> do banco de dados compartilhado? Esta ação não pode ser desfeita.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={deleting}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting ? 'Excluindo...' : 'Sim, excluir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
