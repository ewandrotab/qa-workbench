'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  Edit3,
  Folder,
  FolderCog,
  FolderOpen,
  Globe,
  Inbox,
  Lock,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Star,
  Tag,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import UserMenu from '@/components/UserMenu';
import {
  SQL_PARAMETER_TYPE_LABELS,
  UNCATEGORIZED_LABEL,
  buildSqlLibrarySetupSql,
  evaluateSqlParameters,
  extractSqlParameters,
  filterAndSortSqlCommands,
  formatTagsInput,
  formatUpdatedAtPtBr,
  getDefaultSqlParameterType,
  getSqlEmptyStateKind,
  highlightSqlLines,
  isReservedUncategorizedName,
  normalizeForComparison,
  parseTagsInput,
  resolveCommandCategoryName,
  resolveSqlParameterTypes,
  sanitizeParameterTypes,
  sortCategoriesByName,
  validateCategoryName,
  type SqlCategoryRecord,
  type SqlCommandRecord,
  type SqlParameterType,
  type SqlParameterTypeMap,
  type SqlSidebarFilter,
  type SqlSortOption,
  type SqlTokenType,
} from '@/lib/sqlLibrary';

const PARAM_TYPES_STORAGE_KEY = 'qa-workbench:sql-param-types';

function readStoredParameterTypesMap(): Record<string, SqlParameterTypeMap> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PARAM_TYPES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, SqlParameterTypeMap> = {};
    for (const [cmdId, mapVal] of Object.entries(parsed as Record<string, unknown>)) {
      result[cmdId] = sanitizeParameterTypes(mapVal);
    }
    return result;
  } catch {
    return {};
  }
}

function saveStoredParameterTypes(
  commandId: string,
  types: SqlParameterTypeMap
): void {
  if (typeof window === 'undefined') return;
  try {
    const all = readStoredParameterTypesMap();
    if (Object.keys(types).length === 0) {
      delete all[commandId];
    } else {
      all[commandId] = types;
    }
    window.localStorage.setItem(PARAM_TYPES_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignora indisponibilidade de localStorage
  }
}

function removeStoredParameterTypes(commandId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const all = readStoredParameterTypesMap();
    if (commandId in all) {
      delete all[commandId];
      window.localStorage.setItem(PARAM_TYPES_STORAGE_KEY, JSON.stringify(all));
    }
  } catch {
    // Ignora indisponibilidade de localStorage
  }
}

function getParameterPlaceholder(type: SqlParameterType): string {
  switch (type) {
    case 'integer':
      return 'Ex.: 28';
    case 'competencia':
      return 'Ex.: 08/2026';
    default:
      return "Ex.: O'Brien";
  }
}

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

function isMissingTableError(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  const code = error.code ?? '';
  const msg = (error.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('relation "public.sql_commands" does not exist') ||
    msg.includes('relation "sql_commands" does not exist') ||
    msg.includes('relation "public.sql_categories" does not exist') ||
    msg.includes('relation "sql_categories" does not exist')
  );
}

function tokenClassName(type: SqlTokenType): string {
  switch (type) {
    case 'keyword':
      return 'text-sky-400 font-semibold';
    case 'comment':
      return 'text-emerald-400/80 italic';
    case 'string':
      return 'text-amber-300';
    case 'parameter':
      return 'rounded bg-fuchsia-500/20 px-1 py-0.5 text-fuchsia-300 font-semibold';
    default:
      return 'text-slate-100';
  }
}

function SqlCodeViewer({ sql }: { sql: string }) {
  const lines = useMemo(() => highlightSqlLines(sql), [sql]);
  const lineNumberWidth = Math.max(2, String(lines.length).length);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-inner">
      <div className="py-3.5">
        <pre className="m-0 font-mono text-[13px] leading-6 text-slate-100">
          {lines.map((line) => (
            <div
              key={line.lineNumber}
              className="flex items-start px-4 hover:bg-white/[0.03]"
            >
              <span
                aria-hidden="true"
                style={{ minWidth: `${lineNumberWidth + 1}ch` }}
                className="select-none pr-4 text-right text-slate-500 border-r border-slate-800/90 mr-4 shrink-0"
              >
                {line.lineNumber}
              </span>
              <code className="min-w-0 flex-1 whitespace-pre-wrap break-words">
                {line.tokens.length === 0
                  ? '\u00A0'
                  : line.tokens.map((token, idx) => (
                      <span key={idx} className={tokenClassName(token.type)}>
                        {token.value}
                      </span>
                    ))}
              </code>
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}

type FeedbackMessage = {
  type: 'success' | 'error';
  text: string;
};

export function SqlLibraryWorkbench() {
  const [commands, setCommands] = useState<SqlCommandRecord[]>([]);
  const [categories, setCategories] = useState<SqlCategoryRecord[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => new Set());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserLabel, setCurrentUserLabel] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsTableSetup, setNeedsTableSetup] = useState(false);

  // Tela ativa: biblioteca ou gerenciar categorias
  const [activeView, setActiveView] = useState<'library' | 'categories'>('library');

  // Filtros, busca, ordenação e seleção
  const [sidebarFilter, setSidebarFilter] = useState<SqlSidebarFilter>({
    type: 'all',
  });
  const [search, setSearch] = useState('');
  const [sortOption, setSortOption] = useState<SqlSortOption>('name_asc');
  const [selectedCommandId, setSelectedCommandId] = useState<string | null>(null);

  // Feedbacks
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);
  const [copiedCommandId, setCopiedCommandId] = useState<string | null>(null);
  const [copiedMode, setCopiedMode] = useState<'sql' | 'template' | 'filled' | null>(null);
  const [copiedSetupSql, setCopiedSetupSql] = useState(false);

  // Valores temporários preenchidos para parâmetros (apenas em memória; nunca salvos)
  const [paramValuesByCommandId, setParamValuesByCommandId] = useState<
    Record<string, Record<string, string>>
  >({});

  // Modal de Criar / Editar Comando
  const [isCommandModalOpen, setIsCommandModalOpen] = useState(false);
  const [editingCommand, setEditingCommand] = useState<SqlCommandRecord | null>(
    null
  );
  const [formName, setFormName] = useState('');
  const [formCategoryInput, setFormCategoryInput] = useState('');
  const [showCategorySuggestions, setShowCategorySuggestions] = useState(false);
  const [formTags, setFormTags] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formSqlCode, setFormSqlCode] = useState('');
  const [formParameterTypes, setFormParameterTypes] = useState<SqlParameterTypeMap>({});
  const [formIsPublic, setFormIsPublic] = useState(true);
  const [formIsActive, setFormIsActive] = useState(true);
  const [commandFormError, setCommandFormError] = useState<string | null>(null);
  const [savingCommand, setSavingCommand] = useState(false);
  const [togglingStatusId, setTogglingStatusId] = useState<string | null>(null);

  // Modal de Exclusão de Comando
  const [deleteCommandTarget, setDeleteCommandTarget] =
    useState<SqlCommandRecord | null>(null);
  const [deletingCommand, setDeletingCommand] = useState(false);

  // Gerenciar Categorias: criação, renomeação e exclusão
  const [newCategoryName, setNewCategoryName] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [categoryScreenFeedback, setCategoryScreenFeedback] =
    useState<FeedbackMessage | null>(null);

  const [renameTarget, setRenameTarget] = useState<SqlCategoryRecord | null>(
    null
  );
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [renamingCategory, setRenamingCategory] = useState(false);

  const [deleteCategoryTarget, setDeleteCategoryTarget] =
    useState<SqlCategoryRecord | null>(null);
  const [deletingCategory, setDeletingCategory] = useState(false);

  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!feedback || feedback.type !== 'success') return;
    const timer = setTimeout(() => {
      setFeedback(null);
    }, 3000);
    return () => clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (!categoryScreenFeedback || categoryScreenFeedback.type !== 'success') {
      return;
    }
    const timer = setTimeout(() => {
      setCategoryScreenFeedback(null);
    }, 3000);
    return () => clearTimeout(timer);
  }, [categoryScreenFeedback]);

  const fetchDataFromDb = useCallback(async () => {
    try {
      const supabase = createClient();

      const [userRes, categoriesRes, commandsRes] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from('sql_categories').select('*').order('name', { ascending: true }),
        supabase
          .from('sql_commands')
          .select('*')
          .order('updated_at', { ascending: false }),
      ]);

      const authUser = userRes.data.user;
      const userId = authUser?.id ?? null;
      const meta = authUser?.user_metadata as
        | { full_name?: unknown; name?: unknown }
        | undefined;
      const metaName =
        (typeof meta?.full_name === 'string' && meta.full_name.trim()) ||
        (typeof meta?.name === 'string' && meta.name.trim()) ||
        null;
      const userLabel = metaName ?? authUser?.email ?? null;

      if (categoriesRes.error || commandsRes.error) {
        const err = categoriesRes.error ?? commandsRes.error;
        if (isMissingTableError(err)) {
          return {
            needsSetup: true,
            userId,
            userLabel,
            categories: [] as SqlCategoryRecord[],
            commands: [] as SqlCommandRecord[],
            favorites: new Set<string>(),
            error: null as string | null,
          };
        }
        return {
          needsSetup: false,
          userId,
          userLabel,
          categories: [] as SqlCategoryRecord[],
          commands: [] as SqlCommandRecord[],
          favorites: new Set<string>(),
          error: `Erro ao carregar a biblioteca SQL: ${err?.message ?? 'erro desconhecido'}`,
        };
      }

      const { data: favRows, error: favError } = await supabase
        .from('sql_command_favorites')
        .select('command_id');

      const favorites =
        !favError && favRows
          ? new Set(favRows.map((row) => String(row.command_id)))
          : new Set<string>();

      const storedTypesByCmd = readStoredParameterTypesMap();
      const normalizedCommands: SqlCommandRecord[] = (commandsRes.data ?? []).map(
        (row) => {
          const dbParamTypes = sanitizeParameterTypes(
            (row as { parameter_types?: unknown }).parameter_types
          );
          const mergedParamTypes =
            Object.keys(dbParamTypes).length > 0
              ? dbParamTypes
              : storedTypesByCmd[String(row.id)] ?? {};
          const rawAuthor = (row as { created_by_name?: unknown }).created_by_name;
          const rawUpdatedBy = (row as { updated_by_name?: unknown }).updated_by_name;
          return {
            ...(row as SqlCommandRecord),
            tags: Array.isArray(row.tags) ? row.tags : [],
            description: typeof row.description === 'string' ? row.description : '',
            is_public: typeof row.is_public === 'boolean' ? row.is_public : true,
            is_active: typeof row.is_active === 'boolean' ? row.is_active : true,
            parameter_types: mergedParamTypes,
            created_by_name:
              typeof rawAuthor === 'string' && rawAuthor.trim()
                ? rawAuthor.trim()
                : null,
            updated_by_name:
              typeof rawUpdatedBy === 'string' && rawUpdatedBy.trim()
                ? rawUpdatedBy.trim()
                : null,
          };
        }
      );

      return {
        needsSetup: false,
        userId,
        userLabel,
        categories: sortCategoriesByName(
          (categoriesRes.data ?? []) as SqlCategoryRecord[]
        ),
        commands: normalizedCommands,
        favorites,
        error: null as string | null,
      };
    } catch {
      return {
        needsSetup: false,
        userId: null as string | null,
        userLabel: null as string | null,
        categories: [] as SqlCategoryRecord[],
        commands: [] as SqlCommandRecord[],
        favorites: new Set<string>(),
        error:
          'Não foi possível conectar ao Supabase. Verifique suas variáveis de ambiente.',
      };
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    const result = await fetchDataFromDb();
    setNeedsTableSetup(result.needsSetup);
    setCurrentUserId(result.userId);
    setCurrentUserLabel(result.userLabel);
    if (result.error) {
      setFeedback({ type: 'error', text: result.error });
    } else {
      setCategories(result.categories);
      setCommands(result.commands);
      setFavoriteIds(result.favorites);
    }
    setLoading(false);
  }, [fetchDataFromDb]);

  useEffect(() => {
    let active = true;
    void fetchDataFromDb().then((result) => {
      if (!active) return;
      setNeedsTableSetup(result.needsSetup);
      setCurrentUserId(result.userId);
      setCurrentUserLabel(result.userLabel);
      if (result.error) {
        setFeedback({ type: 'error', text: result.error });
      } else {
        setCategories(result.categories);
        setCommands(result.commands);
        setFavoriteIds(result.favorites);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchDataFromDb]);

  const sortedCategories = useMemo(
    () => sortCategoriesByName(categories),
    [categories]
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((cat) => [cat.id, cat])),
    [categories]
  );

  const activeCommands = useMemo(
    () => commands.filter((cmd) => cmd.is_active),
    [commands]
  );

  const inactiveCount = useMemo(
    () => commands.length - activeCommands.length,
    [commands.length, activeCommands.length]
  );

  // Total de comandos por categoria (ativos + inativos) — usado na tela "Gerenciar categorias"
  const countsByCategoryId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const cmd of commands) {
      if (cmd.category_id && categoryMap.has(cmd.category_id)) {
        counts.set(cmd.category_id, (counts.get(cmd.category_id) ?? 0) + 1);
      }
    }
    return counts;
  }, [commands, categoryMap]);

  // Comandos ativos por categoria — exibido nos filtros do menu lateral
  const activeCountsByCategoryId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const cmd of activeCommands) {
      if (cmd.category_id && categoryMap.has(cmd.category_id)) {
        counts.set(cmd.category_id, (counts.get(cmd.category_id) ?? 0) + 1);
      }
    }
    return counts;
  }, [activeCommands, categoryMap]);

  const uncategorizedCount = useMemo(() => {
    let count = 0;
    for (const cmd of activeCommands) {
      if (!cmd.category_id || !categoryMap.has(cmd.category_id)) {
        count += 1;
      }
    }
    return count;
  }, [activeCommands, categoryMap]);

  const favoritesCount = useMemo(() => {
    let count = 0;
    for (const cmd of activeCommands) {
      if (favoriteIds.has(cmd.id)) {
        count += 1;
      }
    }
    return count;
  }, [activeCommands, favoriteIds]);

  const privateCount = useMemo(() => {
    let count = 0;
    for (const cmd of activeCommands) {
      if (!cmd.is_public) {
        count += 1;
      }
    }
    return count;
  }, [activeCommands]);

  const effectiveSidebarFilter = useMemo<SqlSidebarFilter>(() => {
    if (sidebarFilter.type === 'uncategorized' && uncategorizedCount === 0) {
      return { type: 'all' };
    }
    return sidebarFilter;
  }, [sidebarFilter, uncategorizedCount]);

  const filteredCommands = useMemo(
    () =>
      filterAndSortSqlCommands(commands, {
        search,
        filter: effectiveSidebarFilter,
        sort: sortOption,
        favoriteIds,
        categoryMap,
      }),
    [commands, search, effectiveSidebarFilter, sortOption, favoriteIds, categoryMap]
  );

  // Mantém um comando selecionado válido dentro da lista filtrada
  const effectiveSelectedCommand = useMemo(() => {
    if (filteredCommands.length === 0) return null;
    if (selectedCommandId) {
      const found = filteredCommands.find((c) => c.id === selectedCommandId);
      if (found) return found;
    }
    return filteredCommands[0];
  }, [filteredCommands, selectedCommandId]);

  const emptyStateKind = useMemo(
    () =>
      getSqlEmptyStateKind({
        totalCommands: activeCommands.length,
        filteredCount: filteredCommands.length,
        search,
        filter: effectiveSidebarFilter,
      }),
    [activeCommands.length, filteredCommands.length, search, effectiveSidebarFilter]
  );

  const activeFilterLabel = useMemo(() => {
    if (effectiveSidebarFilter.type === 'all') return 'Todos os comandos';
    if (effectiveSidebarFilter.type === 'favorites') return 'Favoritos';
    if (effectiveSidebarFilter.type === 'private') return 'Privados';
    if (effectiveSidebarFilter.type === 'inactive') return 'Inativos';
    if (effectiveSidebarFilter.type === 'uncategorized') return UNCATEGORIZED_LABEL;
    return categoryMap.get(effectiveSidebarFilter.categoryId)?.name ?? 'Categoria';
  }, [effectiveSidebarFilter, categoryMap]);

  // Sugestões de categoria no formulário de comando
  const filteredCategorySuggestions = useMemo(() => {
    const query = normalizeForComparison(formCategoryInput);
    if (!query) return sortedCategories;
    return sortedCategories.filter((cat) =>
      normalizeForComparison(cat.name).includes(query)
    );
  }, [sortedCategories, formCategoryInput]);

  const parsedFormTagsPreview = useMemo(
    () => parseTagsInput(formTags),
    [formTags]
  );

  // Parâmetros detectados no editor (cadastro/edição)
  const detectedFormParameters = useMemo(
    () => extractSqlParameters(formSqlCode),
    [formSqlCode]
  );

  // Avaliação dos parâmetros do comando selecionado (prévia e validação)
  const selectedParamEvaluation = useMemo(() => {
    if (!effectiveSelectedCommand) return null;
    const tempValues = paramValuesByCommandId[effectiveSelectedCommand.id] ?? {};
    return evaluateSqlParameters(
      effectiveSelectedCommand.sql_code,
      effectiveSelectedCommand.parameter_types,
      tempValues
    );
  }, [effectiveSelectedCommand, paramValuesByCommandId]);

  function handleParamValueChange(commandId: string, paramName: string, value: string) {
    setParamValuesByCommandId((prev) => ({
      ...prev,
      [commandId]: {
        ...(prev[commandId] ?? {}),
        [paramName]: value,
      },
    }));
  }

  function handleClearParamValues(commandId: string) {
    setParamValuesByCommandId((prev) => {
      const next = { ...prev };
      delete next[commandId];
      return next;
    });
  }

  async function copySqlWithFeedback(
    commandId: string,
    text: string,
    mode: 'sql' | 'template' | 'filled',
    successMessage: string
  ) {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedCommandId(commandId);
      setCopiedMode(mode);
      setFeedback({ type: 'success', text: successMessage });
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = setTimeout(() => {
        setCopiedCommandId(null);
        setCopiedMode(null);
      }, 2500);
    } else {
      setFeedback({
        type: 'error',
        text: 'Não foi possível copiar o comando SQL para a área de transferência.',
      });
    }
  }

  async function handleCopySql(command: SqlCommandRecord) {
    await copySqlWithFeedback(
      command.id,
      command.sql_code,
      'sql',
      'Comando SQL copiado.'
    );
  }

  async function handleCopyTemplate(command: SqlCommandRecord) {
    await copySqlWithFeedback(
      command.id,
      command.sql_code,
      'template',
      'Modelo SQL copiado.'
    );
  }

  async function handleCopyFilledSql(command: SqlCommandRecord, filledSql: string) {
    await copySqlWithFeedback(
      command.id,
      filledSql,
      'filled',
      'Comando SQL copiado.'
    );
  }

  async function handleCopySetupSql() {
    const ok = await copyToClipboard(buildSqlLibrarySetupSql());
    if (ok) {
      setCopiedSetupSql(true);
      setTimeout(() => setCopiedSetupSql(false), 2500);
    }
  }

  async function handleToggleFavorite(commandId: string) {
    const wasFavorite = favoriteIds.has(commandId);

    // Atualização otimista
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (wasFavorite) {
        next.delete(commandId);
      } else {
        next.add(commandId);
      }
      return next;
    });

    try {
      const supabase = createClient();
      if (wasFavorite) {
        const { error } = await supabase
          .from('sql_command_favorites')
          .delete()
          .eq('command_id', commandId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('sql_command_favorites')
          .insert({ command_id: commandId });
        if (error) throw error;
      }
    } catch {
      // Reverte em caso de erro
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (wasFavorite) {
          next.add(commandId);
        } else {
          next.delete(commandId);
        }
        return next;
      });
      setFeedback({
        type: 'error',
        text: 'Não foi possível atualizar o favorito no Supabase.',
      });
    }
  }

  function openCreateCommandModal() {
    setEditingCommand(null);
    setFormName('');
    if (sidebarFilter.type === 'category') {
      setFormCategoryInput(
        categoryMap.get(sidebarFilter.categoryId)?.name ?? ''
      );
    } else {
      setFormCategoryInput('');
    }
    setFormTags('');
    setFormDescription('');
    setFormSqlCode('');
    setFormParameterTypes({});
    setFormIsPublic(effectiveSidebarFilter.type !== 'private');
    setFormIsActive(true);
    setCommandFormError(null);
    setShowCategorySuggestions(false);
    setIsCommandModalOpen(true);
  }

  function openEditCommandModal(command: SqlCommandRecord) {
    setEditingCommand(command);
    setFormName(command.name);
    setFormCategoryInput(
      command.category_id ? categoryMap.get(command.category_id)?.name ?? '' : ''
    );
    setFormTags(formatTagsInput(command.tags));
    setFormDescription(command.description);
    setFormSqlCode(command.sql_code);
    setFormParameterTypes(sanitizeParameterTypes(command.parameter_types));
    setFormIsPublic(command.is_public);
    setFormIsActive(command.is_active);
    setCommandFormError(null);
    setShowCategorySuggestions(false);
    setIsCommandModalOpen(true);
  }

  async function handleToggleActiveStatus(command: SqlCommandRecord) {
    const nextIsActive = !command.is_active;
    const nowIso = new Date().toISOString();
    setTogglingStatusId(command.id);
    setFeedback(null);

    try {
      const supabase = createClient();
      let { error } = await supabase
        .from('sql_commands')
        .update({
          is_active: nextIsActive,
          updated_at: nowIso,
          ...(currentUserLabel ? { updated_by_name: currentUserLabel } : {}),
        })
        .eq('id', command.id);

      if (
        error &&
        (error.code === '42703' || error.code === 'PGRST204') &&
        error.message.toLowerCase().includes('updated_by_name')
      ) {
        const retry = await supabase
          .from('sql_commands')
          .update({ is_active: nextIsActive, updated_at: nowIso })
          .eq('id', command.id);
        error = retry.error;
      }

      if (error) {
        const missingStatusCol =
          error.code === '42703' ||
          error.code === 'PGRST204' ||
          error.message.toLowerCase().includes('is_active');
        setFeedback({
          type: 'error',
          text: missingStatusCol
            ? 'A coluna de status (is_active) ainda não foi criada no Supabase. Execute a migração 20261211_sql_library_status.sql no SQL Editor.'
            : `Não foi possível alterar o status do comando: ${error.message}`,
        });
        return;
      }

      setCommands((prev) =>
        prev.map((item) =>
          item.id === command.id
            ? {
                ...item,
                is_active: nextIsActive,
                updated_at: nowIso,
                updated_by_name: currentUserLabel ?? item.updated_by_name,
              }
            : item
        )
      );
      setFeedback({
        type: 'success',
        text: nextIsActive
          ? `Comando “${command.name}” reativado.`
          : `Comando “${command.name}” movido para Inativos.`,
      });
    } finally {
      setTogglingStatusId(null);
    }
  }

  async function handleSaveCommand(e: React.FormEvent) {
    e.preventDefault();
    setCommandFormError(null);

    const trimmedName = formName.trim();
    const normalizedSql = formSqlCode.replace(/\r\n/g, '\n');

    if (!trimmedName) {
      setCommandFormError('Informe o nome do comando SQL.');
      return;
    }

    if (!normalizedSql.trim()) {
      setCommandFormError('Informe o código SQL.');
      return;
    }

    setSavingCommand(true);
    try {
      const supabase = createClient();

      // Resolver categoria: vazia ou "Sem categoria" => null; existente => id; nova => criar
      const trimmedCategory = formCategoryInput.trim();
      let resolvedCategoryId: string | null = null;
      let updatedCategories = categories;

      if (trimmedCategory && !isReservedUncategorizedName(trimmedCategory)) {
        const normalizedCat = normalizeForComparison(trimmedCategory);
        const existingCategory = categories.find(
          (c) => normalizeForComparison(c.name) === normalizedCat
        );

        if (existingCategory) {
          resolvedCategoryId = existingCategory.id;
        } else {
          const { data: createdCat, error: catError } = await supabase
            .from('sql_categories')
            .insert({
              name: trimmedCategory,
              normalized_name: normalizedCat,
            })
            .select('*')
            .single();

          if (catError) {
            if (catError.code === '23505') {
              // Corrida de concorrência: busca a categoria já existente
              const { data: existingRow } = await supabase
                .from('sql_categories')
                .select('*')
                .eq('normalized_name', normalizedCat)
                .single();
              if (existingRow) {
                const catRecord = existingRow as SqlCategoryRecord;
                resolvedCategoryId = catRecord.id;
                updatedCategories = sortCategoriesByName([
                  ...categories.filter((c) => c.id !== catRecord.id),
                  catRecord,
                ]);
              } else {
                setCommandFormError(
                  `Não foi possível cadastrar a categoria: ${catError.message}`
                );
                return;
              }
            } else {
              setCommandFormError(
                `Não foi possível cadastrar a categoria: ${catError.message}`
              );
              return;
            }
          } else if (createdCat) {
            const catRecord = createdCat as SqlCategoryRecord;
            resolvedCategoryId = catRecord.id;
            updatedCategories = sortCategoriesByName([...categories, catRecord]);
          }
        }
      }

      const parsedTags = parseTagsInput(formTags);
      const nowIso = new Date().toISOString();

      const canChangeVisibility =
        !editingCommand ||
        !editingCommand.created_by ||
        !currentUserId ||
        editingCommand.created_by === currentUserId;
      const effectiveIsPublic = canChangeVisibility
        ? formIsPublic
        : editingCommand.is_public;

      const savedParameterTypes = resolveSqlParameterTypes(
        extractSqlParameters(normalizedSql),
        formParameterTypes
      );

      let savedCommand: SqlCommandRecord | null = null;

      const basePayload = {
        name: trimmedName,
        category_id: resolvedCategoryId,
        tags: parsedTags,
        description: formDescription.trim(),
        sql_code: normalizedSql,
        is_public: effectiveIsPublic,
        is_active: formIsActive,
        updated_at: nowIso,
      };

      const isMissingParamTypesCol = (err: { code?: string; message?: string } | null) => {
        if (!err) return false;
        const msg = (err.message ?? '').toLowerCase();
        return (
          (err.code === '42703' || err.code === 'PGRST204') &&
          msg.includes('parameter_types')
        );
      };

      const isMissingStatusCol = (err: { code?: string; message?: string } | null) => {
        if (!err) return false;
        const msg = (err.message ?? '').toLowerCase();
        return (
          (err.code === '42703' || err.code === 'PGRST204') &&
          msg.includes('is_active')
        );
      };

      const isMissingAuthorCol = (err: { code?: string; message?: string } | null) => {
        if (!err) return false;
        const msg = (err.message ?? '').toLowerCase();
        return (
          (err.code === '42703' || err.code === 'PGRST204') &&
          (msg.includes('created_by_name') || msg.includes('updated_by_name'))
        );
      };

      if (editingCommand) {
        const updateWithOptionalCols: Record<string, unknown> = {
          ...basePayload,
          parameter_types: savedParameterTypes,
          ...(currentUserLabel ? { updated_by_name: currentUserLabel } : {}),
        };

        let { data, error } = await supabase
          .from('sql_commands')
          .update(updateWithOptionalCols)
          .eq('id', editingCommand.id)
          .select('*')
          .single();

        if (isMissingParamTypesCol(error) || isMissingAuthorCol(error)) {
          const fallbackPayload: Record<string, unknown> = { ...basePayload };
          if (!isMissingParamTypesCol(error)) {
            fallbackPayload.parameter_types = savedParameterTypes;
          }
          if (!isMissingAuthorCol(error) && currentUserLabel) {
            fallbackPayload.updated_by_name = currentUserLabel;
          }
          const retry = await supabase
            .from('sql_commands')
            .update(fallbackPayload)
            .eq('id', editingCommand.id)
            .select('*')
            .single();
          if (isMissingParamTypesCol(retry.error) || isMissingAuthorCol(retry.error)) {
            const retryMin = await supabase
              .from('sql_commands')
              .update(basePayload)
              .eq('id', editingCommand.id)
              .select('*')
              .single();
            data = retryMin.data;
            error = retryMin.error;
          } else {
            data = retry.data;
            error = retry.error;
          }
        }

        if (error) {
          if (isMissingStatusCol(error)) {
            setCommandFormError(
              'A coluna de status (is_active) ainda não foi criada no Supabase. Execute a migração 20261211_sql_library_status.sql no SQL Editor.'
            );
            return;
          }
          const missingVisibilityCol =
            error.code === '42703' ||
            error.code === 'PGRST204' ||
            error.message.toLowerCase().includes('is_public');
          setCommandFormError(
            missingVisibilityCol
              ? 'A coluna de visibilidade (is_public) ainda não foi criada no Supabase. Execute a migração 20261211_sql_library_visibility.sql no SQL Editor.'
              : `Não foi possível atualizar o comando: ${error.message}`
          );
          return;
        }

        if (data) {
          const rawUpdatedBy = (data as { updated_by_name?: unknown }).updated_by_name;
          savedCommand = {
            ...(data as SqlCommandRecord),
            tags: Array.isArray(data.tags) ? data.tags : [],
            description: typeof data.description === 'string' ? data.description : '',
            is_public: typeof data.is_public === 'boolean' ? data.is_public : true,
            is_active: typeof data.is_active === 'boolean' ? data.is_active : true,
            parameter_types: savedParameterTypes,
            created_by_name:
              typeof (data as { created_by_name?: unknown }).created_by_name === 'string'
                ? ((data as { created_by_name?: string }).created_by_name ?? null)
                : editingCommand.created_by_name,
            updated_by_name:
              typeof rawUpdatedBy === 'string' && rawUpdatedBy.trim()
                ? rawUpdatedBy.trim()
                : currentUserLabel ?? editingCommand.updated_by_name,
          };
        }
      } else {
        const insertWithOptionalCols: Record<string, unknown> = {
          ...basePayload,
          parameter_types: savedParameterTypes,
          ...(currentUserLabel ? { created_by_name: currentUserLabel } : {}),
        };

        let { data, error } = await supabase
          .from('sql_commands')
          .insert(insertWithOptionalCols)
          .select('*')
          .single();

        if (isMissingParamTypesCol(error) || isMissingAuthorCol(error)) {
          const fallbackPayload: Record<string, unknown> = { ...basePayload };
          if (!isMissingParamTypesCol(error)) {
            fallbackPayload.parameter_types = savedParameterTypes;
          }
          if (!isMissingAuthorCol(error) && currentUserLabel) {
            fallbackPayload.created_by_name = currentUserLabel;
          }
          const retry = await supabase
            .from('sql_commands')
            .insert(fallbackPayload)
            .select('*')
            .single();
          if (isMissingParamTypesCol(retry.error) || isMissingAuthorCol(retry.error)) {
            const retryMin = await supabase
              .from('sql_commands')
              .insert(basePayload)
              .select('*')
              .single();
            data = retryMin.data;
            error = retryMin.error;
          } else {
            data = retry.data;
            error = retry.error;
          }
        }

        if (error) {
          if (isMissingStatusCol(error)) {
            setCommandFormError(
              'A coluna de status (is_active) ainda não foi criada no Supabase. Execute a migração 20261211_sql_library_status.sql no SQL Editor.'
            );
            return;
          }
          const missingVisibilityCol =
            error.code === '42703' ||
            error.code === 'PGRST204' ||
            error.message.toLowerCase().includes('is_public');
          setCommandFormError(
            missingVisibilityCol
              ? 'A coluna de visibilidade (is_public) ainda não foi criada no Supabase. Execute a migração 20261211_sql_library_visibility.sql no SQL Editor.'
              : `Não foi possível cadastrar o comando: ${error.message}`
          );
          return;
        }

        if (data) {
          const rawAuthor = (data as { created_by_name?: unknown }).created_by_name;
          savedCommand = {
            ...(data as SqlCommandRecord),
            tags: Array.isArray(data.tags) ? data.tags : [],
            description: typeof data.description === 'string' ? data.description : '',
            is_public: typeof data.is_public === 'boolean' ? data.is_public : true,
            is_active: typeof data.is_active === 'boolean' ? data.is_active : true,
            parameter_types: savedParameterTypes,
            created_by_name:
              typeof rawAuthor === 'string' && rawAuthor.trim()
                ? rawAuthor.trim()
                : currentUserLabel,
            updated_by_name: null,
          };
        }
      }

      setCategories(updatedCategories);

      if (savedCommand) {
        saveStoredParameterTypes(savedCommand.id, savedParameterTypes);
        const nextCommands = editingCommand
          ? commands.map((item) =>
              item.id === savedCommand!.id ? savedCommand! : item
            )
          : [savedCommand, ...commands];

        setCommands(nextCommands);
        setSelectedCommandId(savedCommand.id);

        // Garante que o comando salvo fique visível na lista após salvar
        const nextCategoryMap = new Map(updatedCategories.map((c) => [c.id, c]));
        const visibleWithCurrentFilters = filterAndSortSqlCommands(nextCommands, {
          search,
          filter: sidebarFilter,
          sort: sortOption,
          favoriteIds,
          categoryMap: nextCategoryMap,
        }).some((c) => c.id === savedCommand!.id);

        if (!visibleWithCurrentFilters) {
          setSearch('');
          setSidebarFilter(
            savedCommand.is_active ? { type: 'all' } : { type: 'inactive' }
          );
        }

        setFeedback({
          type: 'success',
          text: editingCommand
            ? `Comando “${savedCommand.name}” atualizado com sucesso.`
            : `Comando “${savedCommand.name}” cadastrado com sucesso.`,
        });
      }

      setIsCommandModalOpen(false);
      setEditingCommand(null);
      setActiveView('library');
    } catch {
      setCommandFormError('Ocorreu um erro inesperado ao salvar o comando SQL.');
    } finally {
      setSavingCommand(false);
    }
  }

  async function handleConfirmDeleteCommand() {
    if (!deleteCommandTarget) return;
    setDeletingCommand(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('sql_commands')
        .delete()
        .eq('id', deleteCommandTarget.id);

      if (error) {
        setFeedback({
          type: 'error',
          text: `Não foi possível excluir o comando: ${error.message}`,
        });
        return;
      }

      const removedId = deleteCommandTarget.id;
      const removedName = deleteCommandTarget.name;
      removeStoredParameterTypes(removedId);
      setParamValuesByCommandId((prev) => {
        const next = { ...prev };
        delete next[removedId];
        return next;
      });
      setCommands((prev) => prev.filter((item) => item.id !== removedId));
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        next.delete(removedId);
        return next;
      });
      if (selectedCommandId === removedId) {
        setSelectedCommandId(null);
      }
      setDeleteCommandTarget(null);
      setFeedback({
        type: 'success',
        text: `Comando “${removedName}” excluído com sucesso.`,
      });
    } finally {
      setDeletingCommand(false);
    }
  }

  // ==================== GERENCIAR CATEGORIAS ====================

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    setCategoryScreenFeedback(null);

    const validation = validateCategoryName(newCategoryName, categories);
    if (!validation.valid) {
      setCategoryScreenFeedback({
        type: 'error',
        text: validation.error ?? 'Nome de categoria inválido.',
      });
      return;
    }

    setCreatingCategory(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('sql_categories')
        .insert({
          name: validation.trimmedName,
          normalized_name: validation.normalizedName,
        })
        .select('*')
        .single();

      if (error) {
        if (error.code === '23505') {
          setCategoryScreenFeedback({
            type: 'error',
            text: `Já existe uma categoria equivalente a “${validation.trimmedName}”.`,
          });
        } else {
          setCategoryScreenFeedback({
            type: 'error',
            text: `Não foi possível cadastrar a categoria: ${error.message}`,
          });
        }
        return;
      }

      if (data) {
        setCategories((prev) =>
          sortCategoriesByName([...prev, data as SqlCategoryRecord])
        );
      }
      setNewCategoryName('');
      setCategoryScreenFeedback({
        type: 'success',
        text: `Categoria “${validation.trimmedName}” cadastrada com sucesso.`,
      });
    } finally {
      setCreatingCategory(false);
    }
  }

  function openRenameModal(category: SqlCategoryRecord) {
    setRenameTarget(category);
    setRenameValue(category.name);
    setRenameError(null);
  }

  async function handleConfirmRenameCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!renameTarget) return;
    setRenameError(null);

    const validation = validateCategoryName(
      renameValue,
      categories,
      renameTarget.id
    );
    if (!validation.valid) {
      setRenameError(validation.error ?? 'Nome de categoria inválido.');
      return;
    }

    setRenamingCategory(true);
    try {
      const supabase = createClient();
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from('sql_categories')
        .update({
          name: validation.trimmedName,
          normalized_name: validation.normalizedName,
          updated_at: nowIso,
        })
        .eq('id', renameTarget.id)
        .select('*')
        .single();

      if (error) {
        if (error.code === '23505') {
          setRenameError(
            `Já existe outra categoria cadastrada com o nome equivalente a “${validation.trimmedName}”.`
          );
        } else {
          setRenameError(
            `Não foi possível renomear a categoria: ${error.message}`
          );
        }
        return;
      }

      if (data) {
        const updated = data as SqlCategoryRecord;
        setCategories((prev) =>
          sortCategoriesByName(
            prev.map((cat) => (cat.id === updated.id ? updated : cat))
          )
        );
      }

      const oldName = renameTarget.name;
      setRenameTarget(null);
      setCategoryScreenFeedback({
        type: 'success',
        text:
          oldName === validation.trimmedName
            ? `Categoria “${validation.trimmedName}” mantida sem alterações.`
            : `Categoria “${oldName}” renomeada para “${validation.trimmedName}”.`,
      });
    } finally {
      setRenamingCategory(false);
    }
  }

  async function handleConfirmDeleteCategory() {
    if (!deleteCategoryTarget) return;
    setDeletingCategory(true);
    setCategoryScreenFeedback(null);

    try {
      const supabase = createClient();
      const targetId = deleteCategoryTarget.id;
      const targetName = deleteCategoryTarget.name;
      const affectedCount = countsByCategoryId.get(targetId) ?? 0;

      const { error } = await supabase
        .from('sql_categories')
        .delete()
        .eq('id', targetId);

      if (error) {
        setCategoryScreenFeedback({
          type: 'error',
          text: `Não foi possível excluir a categoria: ${error.message}`,
        });
        return;
      }

      setCategories((prev) => prev.filter((cat) => cat.id !== targetId));
      setCommands((prev) =>
        prev.map((cmd) =>
          cmd.category_id === targetId ? { ...cmd, category_id: null } : cmd
        )
      );

      if (
        sidebarFilter.type === 'category' &&
        sidebarFilter.categoryId === targetId
      ) {
        setSidebarFilter({ type: 'all' });
      }

      setDeleteCategoryTarget(null);
      setCategoryScreenFeedback({
        type: 'success',
        text:
          affectedCount > 0
            ? `Categoria “${targetName}” excluída. ${affectedCount} ${
                affectedCount === 1
                  ? 'comando foi movido'
                  : 'comandos foram movidos'
              } para “${UNCATEGORIZED_LABEL}”.`
            : `Categoria “${targetName}” excluída com sucesso.`,
      });
    } finally {
      setDeletingCategory(false);
    }
  }

  const deleteCategoryAffectedCount = deleteCategoryTarget
    ? countsByCategoryId.get(deleteCategoryTarget.id) ?? 0
    : 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-50/70 via-slate-50 to-slate-100/80 text-base text-slate-900">
      {/* Cabeçalho Portal da Ferramenta */}
      <header className="relative bg-slate-900 text-white shadow-lg overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,165,233,0.22),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(37,99,235,0.18),transparent_45%)]"
        />
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern
              id="sql-library-grid"
              width="32"
              height="32"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="white"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#sql-library-grid)" />
        </svg>

        <div className="relative max-w-[108rem] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/25 ring-1 ring-white/20">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Biblioteca SQL
                </h1>
                <span className="hidden md:inline-flex items-center rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-200 ring-1 ring-inset ring-sky-400/30">
                  SQL Server • Folha &amp; eSocial • Supabase
                </span>
              </div>
              <p className="text-sm sm:text-base text-slate-300 mt-1">
                Cadastre, organize e reutilize comandos SQL do dia a dia de QA para consulta e cópia rápida
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 backdrop-blur-xs px-4 py-2 text-sm font-medium text-slate-100 hover:bg-white/20 hover:text-white transition-all"
            >
              <ArrowLeft className="h-4 w-4" />
              Ferramentas
            </Link>
            <UserMenu />
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 w-full max-w-[108rem] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {/* Estado: Tabelas ainda não criadas no Supabase */}
        {needsTableSetup ? (
          <div className="rounded-2xl border border-sky-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                <Database className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-slate-900">
                  Configuração inicial no Supabase
                </h2>
                <p className="text-sm text-slate-600">
                  As tabelas <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">sql_categories</code>,{' '}
                  <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">sql_commands</code> e{' '}
                  <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">sql_command_favorites</code> ainda não existem no seu projeto Supabase.
                  Execute o script SQL abaixo no <strong>SQL Editor</strong> do Supabase Dashboard e depois clique em <strong>Verificar novamente</strong>.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopySetupSql}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 transition-colors cursor-pointer"
              >
                {copiedSetupSql ? (
                  <>
                    <Check className="h-4 w-4" />
                    Script copiado!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copiar script SQL
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                Verificar novamente
              </button>
            </div>

            <div className="max-h-96 overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-4">
              <pre className="font-mono text-xs text-slate-200 whitespace-pre">
                {buildSqlLibrarySetupSql()}
              </pre>
            </div>
          </div>
        ) : activeView === 'categories' ? (
          /* ==================== TELA: GERENCIAR CATEGORIAS ==================== */
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700 border border-sky-200/70">
                  <FolderCog className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Gerenciar categorias
                  </h2>
                  <p className="text-sm text-slate-500">
                    Cadastre, renomeie ou exclua categorias da sua biblioteca SQL
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCategoryScreenFeedback(null);
                  setActiveView('library');
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-400 transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar à biblioteca
              </button>
            </div>

            {categoryScreenFeedback && (
              <div
                role={categoryScreenFeedback.type === 'error' ? 'alert' : 'status'}
                className={`flex items-start justify-between gap-3 rounded-2xl border p-4 text-sm shadow-xs ${
                  categoryScreenFeedback.type === 'error'
                    ? 'border-red-200 bg-red-50 text-red-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {categoryScreenFeedback.type === 'error' ? (
                    <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                  )}
                  <span>{categoryScreenFeedback.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCategoryScreenFeedback(null)}
                  className="opacity-70 hover:opacity-100 cursor-pointer"
                  aria-label="Fechar mensagem"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Formulário: Nova categoria */}
              <div className="lg:col-span-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Nova categoria
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Você pode criar categorias antes mesmo de cadastrar comandos vinculados.
                  </p>
                </div>

                <form onSubmit={handleCreateCategory} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="new-category-name"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Nome da categoria
                    </label>
                    <input
                      id="new-category-name"
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Ex.: Diagnóstico, eSocial, Folha Mensal"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={creatingCategory}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    {creatingCategory ? 'Salvando...' : 'Adicionar categoria'}
                  </button>
                </form>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1">
                  <p className="font-semibold text-slate-700">Regras de cadastro:</p>
                  <p>
                    • Espaços extras no início e no fim são removidos automaticamente.
                  </p>
                  <p>
                    • Maiúsculas, minúsculas e acentos são preservados na exibição, mas ignorados na verificação de duplicidade.
                  </p>
                  <p>
                    • “{UNCATEGORIZED_LABEL}” é uma opção do sistema para comandos sem categoria.
                  </p>
                </div>
              </div>

              {/* Lista: Categorias cadastradas */}
              <div className="lg:col-span-8 rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Categorias cadastradas
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {sortedCategories.length}{' '}
                      {sortedCategories.length === 1
                        ? 'categoria cadastrada'
                        : 'categorias cadastradas'}
                    </p>
                  </div>
                </div>

                {sortedCategories.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <Folder className="h-10 w-10 mx-auto text-slate-300" />
                    <p className="text-sm font-semibold text-slate-700">
                      Nenhuma categoria cadastrada ainda
                    </p>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Use o formulário “Nova categoria” ao lado para organizar seus comandos por módulo, tipo de diagnóstico ou evento do eSocial.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {sortedCategories.map((cat) => {
                      const linkedCount = countsByCategoryId.get(cat.id) ?? 0;
                      return (
                        <li
                          key={cat.id}
                          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                              <Folder className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">
                                {cat.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {linkedCount}{' '}
                                {linkedCount === 1
                                  ? 'comando vinculado'
                                  : 'comandos vinculados'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => openRenameModal(cat)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-400 transition-colors cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Renomear
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteCategoryTarget(cat)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/60 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Excluir
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </section>
        ) : (
          /* ==================== TELA: BIBLIOTECA SQL (3 ÁREAS) ==================== */
          <section className="space-y-4">
            {/* Barra superior da biblioteca */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xl font-bold text-slate-900">
                    Meus comandos SQL
                  </h2>
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {activeCommands.length}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 lg:max-w-3xl lg:justify-end">
                  {/* Campo de busca */}
                  <div className="relative flex-1 sm:max-w-md">
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Buscar por nome, descrição, categoria, tags ou SQL..."
                      aria-label="Buscar comandos SQL"
                      className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-9 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        aria-label="Limpar busca"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* Seletor de ordenação */}
                  <select
                    value={sortOption}
                    onChange={(e) =>
                      setSortOption(e.target.value as SqlSortOption)
                    }
                    aria-label="Ordenar comandos"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 cursor-pointer"
                  >
                    <option value="name_asc">Nome (A–Z)</option>
                    <option value="recent">Mais recentes</option>
                  </select>

                  {/* Botão + Novo comando */}
                  <button
                    type="button"
                    onClick={openCreateCommandModal}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-sky-500 hover:to-blue-500 transition-all shrink-0 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Novo comando
                  </button>
                </div>
              </div>
            </div>

            {/* Banner de feedback (cópia, sucesso ou erro) */}
            {feedback && (
              <div
                role={feedback.type === 'error' ? 'alert' : 'status'}
                className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm shadow-xs ${
                  feedback.type === 'error'
                    ? 'border-red-200 bg-red-50 text-red-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {feedback.type === 'error' ? (
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  )}
                  <span className="font-medium">{feedback.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  className="opacity-70 hover:opacity-100 cursor-pointer"
                  aria-label="Fechar mensagem"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 shadow-xs">
                Carregando biblioteca SQL...
              </div>
            ) : (
              /* Grid em 2 colunas: Esquerda (Menu Lateral + Lista de Comandos) | Direita (Painel de Detalhes) */
              <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)] gap-4 items-start">
                {/* Coluna da Esquerda: ÁREA 1 (Menu Lateral) + ÁREA 2 (Lista de Comandos) */}
                <div className="flex flex-col gap-4 min-w-0">
                {/* ÁREA 1: Menu Lateral */}
                <aside className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs space-y-4">
                  <nav aria-label="Filtros da biblioteca SQL" className="space-y-1">
                    <button
                      type="button"
                      onClick={() => setSidebarFilter({ type: 'all' })}
                      className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                        effectiveSidebarFilter.type === 'all'
                          ? 'bg-sky-50 text-sky-800 font-semibold ring-1 ring-inset ring-sky-200'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Database className="h-4 w-4 shrink-0" />
                        <span className="truncate">Todos os comandos</span>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          effectiveSidebarFilter.type === 'all'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {activeCommands.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSidebarFilter({ type: 'favorites' })}
                      className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                        effectiveSidebarFilter.type === 'favorites'
                          ? 'bg-amber-50 text-amber-800 font-semibold ring-1 ring-inset ring-amber-200'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Star
                          className={`h-4 w-4 shrink-0 ${
                            effectiveSidebarFilter.type === 'favorites'
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-amber-500'
                          }`}
                        />
                        <span className="truncate">Favoritos</span>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          effectiveSidebarFilter.type === 'favorites'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {favoritesCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSidebarFilter({ type: 'private' })}
                      className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                        effectiveSidebarFilter.type === 'private'
                          ? 'bg-violet-50 text-violet-800 font-semibold ring-1 ring-inset ring-violet-200'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Lock
                          className={`h-4 w-4 shrink-0 ${
                            effectiveSidebarFilter.type === 'private'
                              ? 'text-violet-600'
                              : 'text-violet-500'
                          }`}
                        />
                        <span className="truncate">Privados</span>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          effectiveSidebarFilter.type === 'private'
                            ? 'bg-violet-100 text-violet-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {privateCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSidebarFilter({ type: 'inactive' })}
                      className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                        effectiveSidebarFilter.type === 'inactive'
                          ? 'bg-slate-200/80 text-slate-900 font-semibold ring-1 ring-inset ring-slate-300'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Archive
                          className={`h-4 w-4 shrink-0 ${
                            effectiveSidebarFilter.type === 'inactive'
                              ? 'text-slate-700'
                              : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">Inativos</span>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          effectiveSidebarFilter.type === 'inactive'
                            ? 'bg-slate-300/80 text-slate-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {inactiveCount}
                      </span>
                    </button>
                  </nav>

                  {/* Lista de categorias */}
                  <div className="pt-2 border-t border-slate-100 space-y-1">
                    <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Categorias
                    </p>

                    {sortedCategories.length === 0 && uncategorizedCount === 0 ? (
                      <p className="px-3 py-2 text-xs text-slate-400">
                        Nenhuma categoria cadastrada
                      </p>
                    ) : (
                      <div className="space-y-0.5 max-h-[240px] overflow-y-auto pr-0.5">
                        {sortedCategories.map((cat) => {
                          const count = activeCountsByCategoryId.get(cat.id) ?? 0;
                          const isSelected =
                            effectiveSidebarFilter.type === 'category' &&
                            effectiveSidebarFilter.categoryId === cat.id;

                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() =>
                                setSidebarFilter({
                                  type: 'category',
                                  categoryId: cat.id,
                                })
                              }
                              className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-sky-50 text-sky-800 font-semibold ring-1 ring-inset ring-sky-200'
                                  : 'text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                {isSelected ? (
                                  <FolderOpen className="h-4 w-4 shrink-0 text-sky-600" />
                                ) : (
                                  <Folder className="h-4 w-4 shrink-0 text-slate-400" />
                                )}
                                <span className="truncate">{cat.name}</span>
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-xs font-semibold shrink-0 ${
                                  isSelected
                                    ? 'bg-sky-100 text-sky-800'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {count}
                              </span>
                            </button>
                          );
                        })}

                        {/* Filtro de sistema "Sem categoria" — exibido apenas quando houver comandos nessa condição */}
                        {uncategorizedCount > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setSidebarFilter({ type: 'uncategorized' })
                            }
                            className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition-colors cursor-pointer ${
                              effectiveSidebarFilter.type === 'uncategorized'
                                ? 'bg-slate-200/80 text-slate-900 font-semibold ring-1 ring-inset ring-slate-300'
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <Inbox className="h-4 w-4 shrink-0 text-slate-400" />
                              <span className="truncate">
                                {UNCATEGORIZED_LABEL}
                              </span>
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 shrink-0">
                              {uncategorizedCount}
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Opção Gerenciar categorias */}
                  <div className="pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryScreenFeedback(null);
                        setActiveView('categories');
                      }}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-sky-700 hover:bg-sky-50 transition-colors cursor-pointer"
                    >
                      <FolderCog className="h-4 w-4 shrink-0" />
                      <span className="truncate">Gerenciar categorias</span>
                    </button>
                  </div>
                </aside>

                {/* ÁREA 2: Lista de Comandos */}
                <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden flex flex-col">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 bg-slate-50/70">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 truncate">
                      {activeFilterLabel}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 shrink-0">
                      {filteredCommands.length}{' '}
                      {filteredCommands.length === 1 ? 'comando' : 'comandos'}
                    </span>
                  </div>

                  {emptyStateKind ? (
                    <div className="p-8 text-center space-y-3">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                        {emptyStateKind === 'favorites_empty' ? (
                          <Star className="h-6 w-6" />
                        ) : emptyStateKind === 'search_empty' ? (
                          <Search className="h-6 w-6" />
                        ) : emptyStateKind === 'private_empty' ? (
                          <Lock className="h-6 w-6" />
                        ) : emptyStateKind === 'inactive_empty' ? (
                          <Archive className="h-6 w-6" />
                        ) : emptyStateKind === 'category_empty' ? (
                          <Folder className="h-6 w-6" />
                        ) : (
                          <Database className="h-6 w-6" />
                        )}
                      </div>

                      {emptyStateKind === 'library_empty' && (
                        <>
                          <p className="text-sm font-semibold text-slate-800">
                            Sua biblioteca SQL está vazia
                          </p>
                          <p className="text-xs text-slate-500">
                            Cadastre seu primeiro comando SQL de consulta, diagnóstico de folha ou eSocial para começar.
                          </p>
                          <button
                            type="button"
                            onClick={openCreateCommandModal}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 transition-colors cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Novo comando
                          </button>
                        </>
                      )}

                      {emptyStateKind === 'favorites_empty' && (
                        <>
                          <p className="text-sm font-semibold text-slate-800">
                            Nenhum comando favorito ainda
                          </p>
                          <p className="text-xs text-slate-500">
                            Clique no ícone de estrela em qualquer comando para acessá-lo rapidamente por aqui.
                          </p>
                        </>
                      )}

                      {emptyStateKind === 'private_empty' && (
                        <>
                          <p className="text-sm font-semibold text-slate-800">
                            Nenhum comando privado ainda
                          </p>
                          <p className="text-xs text-slate-500">
                            Ao cadastrar ou editar um comando, selecione “Apenas para mim” em Visibilidade para deixá-lo privado.
                          </p>
                          <button
                            type="button"
                            onClick={openCreateCommandModal}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-700 transition-colors cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Novo comando privado
                          </button>
                        </>
                      )}

                      {emptyStateKind === 'inactive_empty' && (
                        <>
                          <p className="text-sm font-semibold text-slate-800">
                            Nenhum comando inativo
                          </p>
                          <p className="text-xs text-slate-500">
                            Comandos marcados como inativos ficam guardados aqui, separados da sua lista principal de uso diário, sem precisar excluí-los.
                          </p>
                        </>
                      )}

                      {emptyStateKind === 'category_empty' && (
                        <>
                          <p className="text-sm font-semibold text-slate-800">
                            Nenhum comando nesta categoria
                          </p>
                          <p className="text-xs text-slate-500">
                            A categoria “{activeFilterLabel}” ainda não possui comandos vinculados.
                          </p>
                          <button
                            type="button"
                            onClick={openCreateCommandModal}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 transition-colors cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Cadastrar comando aqui
                          </button>
                        </>
                      )}

                      {emptyStateKind === 'search_empty' && (
                        <>
                          <p className="text-sm font-semibold text-slate-800">
                            Nenhum resultado para a busca
                          </p>
                          <p className="text-xs text-slate-500">
                            Não encontramos comandos correspondentes a “{search.trim()}”
                            {sidebarFilter.type !== 'all'
                              ? ` em ${activeFilterLabel}`
                              : ''}
                            .
                          </p>
                          <button
                            type="button"
                            onClick={() => setSearch('')}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            Limpar busca
                          </button>
                        </>
                      )}
                    </div>
                  ) : (
                    <ul
                      role="listbox"
                      aria-label="Lista de comandos SQL"
                      className="divide-y divide-slate-100 max-h-[480px] overflow-y-auto"
                    >
                      {filteredCommands.map((cmd) => {
                        const isSelected =
                          effectiveSelectedCommand?.id === cmd.id;
                        const isFavorite = favoriteIds.has(cmd.id);
                        const catName = resolveCommandCategoryName(
                          cmd,
                          categoryMap
                        );

                        return (
                          <li key={cmd.id}>
                            <div
                              role="option"
                              aria-selected={isSelected}
                              tabIndex={0}
                              onClick={() => setSelectedCommandId(cmd.id)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setSelectedCommandId(cmd.id);
                                }
                              }}
                              className={`group relative flex items-start justify-between gap-3 px-4 py-3.5 transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-sky-50/90 border-l-4 border-l-sky-600 pl-3'
                                  : 'hover:bg-slate-50 border-l-4 border-l-transparent pl-3'
                              }`}
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <p
                                  className={`text-sm leading-snug truncate ${
                                    isSelected
                                      ? 'font-bold text-sky-950'
                                      : 'font-semibold text-slate-900'
                                  }`}
                                >
                                  {cmd.name}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${
                                      cmd.category_id && categoryMap.has(cmd.category_id)
                                        ? 'bg-slate-100 text-slate-700'
                                        : 'bg-slate-100 text-slate-500 italic'
                                    }`}
                                  >
                                    {catName}
                                  </span>
                                  {!cmd.is_public && (
                                    <span
                                      title="Visível apenas para você"
                                      className="inline-flex items-center gap-1 rounded-md bg-violet-50 border border-violet-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700"
                                    >
                                      <Lock className="h-2.5 w-2.5" />
                                      Privado
                                    </span>
                                  )}
                                  {!cmd.is_active && (
                                    <span
                                      title="Comando inativo"
                                      className="inline-flex items-center gap-1 rounded-md bg-slate-200/80 border border-slate-300/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700"
                                    >
                                      <Archive className="h-2.5 w-2.5" />
                                      Inativo
                                    </span>
                                  )}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleToggleFavorite(cmd.id);
                                }}
                                aria-label={
                                  isFavorite
                                    ? `Remover ${cmd.name} dos favoritos`
                                    : `Marcar ${cmd.name} como favorito`
                                }
                                title={
                                  isFavorite
                                    ? 'Remover dos favoritos'
                                    : 'Marcar como favorito'
                                }
                                className="mt-0.5 rounded-lg p-1 text-slate-400 hover:bg-amber-50 hover:text-amber-500 transition-colors shrink-0 cursor-pointer"
                              >
                                <Star
                                  className={`h-4 w-4 ${
                                    isFavorite
                                      ? 'fill-amber-400 text-amber-500'
                                      : 'text-slate-300 group-hover:text-slate-400'
                                  }`}
                                />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
                </div>

                {/* Coluna da Direita — ÁREA 3: Painel de Detalhes */}
                <div className="min-w-0 rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
                  {!effectiveSelectedCommand ? (
                    <div className="p-12 text-center space-y-2">
                      <Database className="h-10 w-10 mx-auto text-slate-300" />
                      <p className="text-sm font-semibold text-slate-700">
                        Nenhum comando selecionado
                      </p>
                      <p className="text-xs text-slate-500">
                        Selecione um comando na lista ao lado para visualizar o SQL completo, tags e descrição.
                      </p>
                    </div>
                  ) : (
                    <div className="p-5 sm:p-6 space-y-5">
                      {/* Cabeçalho do detalhe */}
                      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1.5 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-200/80 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
                                <Folder className="h-3 w-3" />
                                {resolveCommandCategoryName(
                                  effectiveSelectedCommand,
                                  categoryMap
                                )}
                              </span>
                              {effectiveSelectedCommand.is_public ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                                  <Globe className="h-3 w-3" />
                                  Todos os usuários
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 border border-violet-200/80 px-2.5 py-0.5 text-xs font-semibold text-violet-800">
                                  <Lock className="h-3 w-3" />
                                  Apenas para mim
                                </span>
                              )}
                              {!effectiveSelectedCommand.is_active && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 border border-slate-300/80 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                  <Archive className="h-3 w-3" />
                                  Inativo
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                                <User className="h-3.5 w-3.5" />
                                Adicionado por{' '}
                                <span className="font-medium text-slate-700">
                                  {effectiveSelectedCommand.created_by_name ??
                                    (effectiveSelectedCommand.created_by &&
                                    effectiveSelectedCommand.created_by === currentUserId &&
                                    currentUserLabel
                                      ? currentUserLabel
                                      : 'Não identificado')}
                                </span>
                                {' em '}
                                {formatUpdatedAtPtBr(
                                  effectiveSelectedCommand.created_at
                                )}
                              </span>
                              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                                <Clock className="h-3.5 w-3.5" />
                                {effectiveSelectedCommand.updated_by_name ? (
                                  <>
                                    Atualizado por{' '}
                                    <span className="font-medium text-slate-700">
                                      {effectiveSelectedCommand.updated_by_name}
                                    </span>
                                    {' em '}
                                  </>
                                ) : (
                                  'Atualizado em '
                                )}
                                {formatUpdatedAtPtBr(
                                  effectiveSelectedCommand.updated_at
                                )}
                              </span>
                            </div>

                            <h3 className="text-xl font-bold text-slate-900 break-words">
                              {effectiveSelectedCommand.name}
                            </h3>
                          </div>
                        </div>

                        {/* Botões de ação */}
                        <div className="flex flex-wrap items-center gap-2">
                          {selectedParamEvaluation &&
                          selectedParamEvaluation.parameters.length > 0 ? (
                            <>
                              <button
                                type="button"
                                disabled={
                                  !selectedParamEvaluation.allValid ||
                                  !selectedParamEvaluation.filledSql
                                }
                                onClick={() => {
                                  if (selectedParamEvaluation.filledSql) {
                                    void handleCopyFilledSql(
                                      effectiveSelectedCommand,
                                      selectedParamEvaluation.filledSql
                                    );
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors cursor-pointer"
                              >
                                {copiedCommandId === effectiveSelectedCommand.id &&
                                copiedMode === 'filled' ? (
                                  <>
                                    <Check className="h-3.5 w-3.5" />
                                    Comando SQL copiado.
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" />
                                    Copiar SQL preenchido
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopyTemplate(effectiveSelectedCommand)
                                }
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                              >
                                {copiedCommandId === effectiveSelectedCommand.id &&
                                copiedMode === 'template' ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                    Modelo SQL copiado.
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" />
                                    Copiar modelo
                                  </>
                                )}
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopySql(effectiveSelectedCommand)
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 transition-colors cursor-pointer"
                            >
                              {copiedCommandId === effectiveSelectedCommand.id &&
                              copiedMode === 'sql' ? (
                                <>
                                  <Check className="h-3.5 w-3.5" />
                                  Comando SQL copiado.
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  Copiar SQL
                                </>
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              void handleToggleFavorite(
                                effectiveSelectedCommand.id
                              )
                            }
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                              favoriteIds.has(effectiveSelectedCommand.id)
                                ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                favoriteIds.has(effectiveSelectedCommand.id)
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-slate-400'
                              }`}
                            />
                            {favoriteIds.has(effectiveSelectedCommand.id)
                              ? 'Favoritado'
                              : 'Favoritar'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              openEditCommandModal(effectiveSelectedCommand)
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Editar
                          </button>

                          <button
                            type="button"
                            disabled={togglingStatusId === effectiveSelectedCommand.id}
                            onClick={() =>
                              void handleToggleActiveStatus(effectiveSelectedCommand)
                            }
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer ${
                              effectiveSelectedCommand.is_active
                                ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                            }`}
                          >
                            {effectiveSelectedCommand.is_active ? (
                              <>
                                <Archive className="h-3.5 w-3.5" />
                                {togglingStatusId === effectiveSelectedCommand.id
                                  ? 'Inativando...'
                                  : 'Inativar'}
                              </>
                            ) : (
                              <>
                                <ArchiveRestore className="h-3.5 w-3.5" />
                                {togglingStatusId === effectiveSelectedCommand.id
                                  ? 'Reativando...'
                                  : 'Reativar'}
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setDeleteCommandTarget(effectiveSelectedCommand)
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Excluir
                          </button>
                        </div>
                      </div>

                      {/* Tags */}
                      {effectiveSelectedCommand.tags.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Tags
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {effectiveSelectedCommand.tags.map((tag) => (
                              <span
                                key={tag}
                                className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200/80 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                              >
                                <Tag className="h-3 w-3 text-slate-400" />
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Descrição */}
                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Descrição
                        </span>
                        {effectiveSelectedCommand.description ? (
                          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                            {effectiveSelectedCommand.description}
                          </p>
                        ) : (
                          <p className="text-sm text-slate-400 italic">
                            Sem descrição cadastrada.
                          </p>
                        )}
                      </div>

                      {/* Parâmetros reutilizáveis (exibido quando o comando contém marcadores) */}
                      {selectedParamEvaluation &&
                        selectedParamEvaluation.parameters.length > 0 && (
                          <div className="rounded-xl border border-sky-200/80 bg-sky-50/40 p-4 space-y-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <SlidersHorizontal className="h-4 w-4 text-sky-600" />
                                <span className="text-xs font-bold uppercase tracking-wider text-sky-900">
                                  Parâmetros
                                </span>
                                <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
                                  {selectedParamEvaluation.parameters.length}
                                </span>
                              </div>

                              <div className="flex items-center gap-3">
                                <span className="text-[11px] text-slate-500">
                                  Valores temporários (não são salvos)
                                </span>
                                {Object.values(
                                  paramValuesByCommandId[effectiveSelectedCommand.id] ?? {}
                                ).some((v) => v.length > 0) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleClearParamValues(effectiveSelectedCommand.id)
                                    }
                                    className="text-xs font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
                                  >
                                    Limpar valores
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                              {selectedParamEvaluation.parameters.map((param) => {
                                const paramType =
                                  selectedParamEvaluation.resolvedTypes[param.name];
                                const validation =
                                  selectedParamEvaluation.validations[param.name];
                                const currentVal =
                                  paramValuesByCommandId[effectiveSelectedCommand.id]?.[
                                    param.name
                                  ] ?? '';
                                const hasTypedInvalid =
                                  currentVal.length > 0 && !validation.valid;

                                return (
                                  <div key={param.name} className="space-y-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <label
                                        htmlFor={`sql-param-${param.name}`}
                                        className="text-xs font-semibold text-slate-800 flex items-center gap-1.5"
                                      >
                                        <code className="rounded bg-white border border-slate-200 px-1.5 py-0.5 font-mono text-[11px] text-fuchsia-700">
                                          {param.marker}
                                        </code>
                                        {param.occurrenceCount > 1 && (
                                          <span className="text-[10px] font-medium text-slate-500">
                                            ({param.occurrenceCount}x)
                                          </span>
                                        )}
                                      </label>
                                      <span className="text-[11px] font-medium text-slate-500">
                                        {SQL_PARAMETER_TYPE_LABELS[paramType]}
                                      </span>
                                    </div>

                                    <input
                                      id={`sql-param-${param.name}`}
                                      type="text"
                                      value={currentVal}
                                      onChange={(e) =>
                                        handleParamValueChange(
                                          effectiveSelectedCommand.id,
                                          param.name,
                                          e.target.value
                                        )
                                      }
                                      placeholder={getParameterPlaceholder(paramType)}
                                      aria-invalid={!validation.valid}
                                      className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                                        hasTypedInvalid
                                          ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                                          : validation.valid
                                          ? 'border-emerald-300 focus:border-emerald-500 focus:ring-emerald-500/20'
                                          : 'border-slate-300 focus:border-sky-500 focus:ring-sky-500/20'
                                      }`}
                                    />

                                    {!validation.valid && validation.error && (
                                      <p
                                        className={`text-[11px] ${
                                          hasTypedInvalid
                                            ? 'text-red-600 font-medium'
                                            : 'text-amber-700'
                                        }`}
                                      >
                                        {validation.error}
                                      </p>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                      {/* Código SQL com numeração de linhas e destaque de sintaxe */}
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                              Código SQL
                            </span>
                            {selectedParamEvaluation &&
                              selectedParamEvaluation.parameters.length > 0 && (
                                <span
                                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                    selectedParamEvaluation.allValid
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                                      : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                                  }`}
                                >
                                  {selectedParamEvaluation.allValid
                                    ? 'Prévia preenchida'
                                    : 'Modelo original'}
                                </span>
                              )}
                          </div>
                          <span className="text-[11px] text-slate-400">
                            Texto somente leitura para consulta e cópia
                          </span>
                        </div>
                        <SqlCodeViewer
                          sql={
                            selectedParamEvaluation
                              ? selectedParamEvaluation.previewSql
                              : effectiveSelectedCommand.sql_code
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* ==================== MODAL: NOVO / EDITAR COMANDO SQL ==================== */}
      {isCommandModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sql-command-modal-title"
        >
          <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2
                id="sql-command-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                {editingCommand ? 'Editar comando SQL' : 'Novo comando SQL'}
              </h2>
              <button
                type="button"
                onClick={() => setIsCommandModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                aria-label="Fechar formulário"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCommand} className="p-6 space-y-4">
              {commandFormError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                  <span>{commandFormError}</span>
                </div>
              )}

              {/* Nome */}
              <div>
                <label
                  htmlFor="sql-form-name"
                  className="block text-sm font-semibold text-slate-700 mb-1"
                >
                  Nome do comando <span className="text-red-500">*</span>
                </label>
                <input
                  id="sql-form-name"
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ex.: Consultar eventos S-1200 rejeitados por competência"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>

              {/* Categoria com sugestões e cadastro inline */}
              <div className="relative">
                <label
                  htmlFor="sql-form-category"
                  className="block text-sm font-semibold text-slate-700 mb-1"
                >
                  Categoria
                </label>
                <input
                  id="sql-form-category"
                  type="text"
                  value={formCategoryInput}
                  onFocus={() => setShowCategorySuggestions(true)}
                  onBlur={() => {
                    // Pequeno atraso para permitir clique na sugestão
                    setTimeout(() => setShowCategorySuggestions(false), 150);
                  }}
                  onChange={(e) => {
                    setFormCategoryInput(e.target.value);
                    setShowCategorySuggestions(true);
                  }}
                  placeholder={`Selecione ou digite uma nova categoria (vazio = ${UNCATEGORIZED_LABEL})`}
                  autoComplete="off"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />

                {showCategorySuggestions &&
                  filteredCategorySuggestions.length > 0 && (
                    <ul className="absolute z-20 mt-1 max-h-44 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                      {filteredCategorySuggestions.map((cat) => (
                        <li key={cat.id}>
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setFormCategoryInput(cat.name);
                              setShowCategorySuggestions(false);
                            }}
                            className="w-full flex items-center justify-between px-3.5 py-2 text-left text-sm text-slate-700 hover:bg-sky-50 hover:text-sky-800 cursor-pointer"
                          >
                            <span>{cat.name}</span>
                            <span className="text-xs text-slate-400">
                              {countsByCategoryId.get(cat.id) ?? 0}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                <p className="mt-1 text-xs text-slate-500">
                  Deixe vazio para salvar em “{UNCATEGORIZED_LABEL}” ou digite um novo nome para criar a categoria automaticamente.
                </p>
              </div>

              {/* Visibilidade */}
              <div>
                <span className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Visibilidade
                </span>
                {(() => {
                  const canEditVisibility =
                    !editingCommand ||
                    !editingCommand.created_by ||
                    !currentUserId ||
                    editingCommand.created_by === currentUserId;

                  return (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          disabled={!canEditVisibility}
                          onClick={() => setFormIsPublic(true)}
                          className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all ${
                            formIsPublic
                              ? 'border-sky-500 bg-sky-50/70 ring-2 ring-sky-500/20'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          } ${!canEditVisibility ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          <Globe
                            className={`h-4 w-4 mt-0.5 shrink-0 ${
                              formIsPublic ? 'text-sky-600' : 'text-slate-400'
                            }`}
                          />
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              Todos os usuários
                            </p>
                            <p className="text-xs text-slate-500">
                              Visível para toda a equipe autenticada
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          disabled={!canEditVisibility}
                          onClick={() => setFormIsPublic(false)}
                          className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all ${
                            !formIsPublic
                              ? 'border-violet-500 bg-violet-50/70 ring-2 ring-violet-500/20'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          } ${!canEditVisibility ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          <Lock
                            className={`h-4 w-4 mt-0.5 shrink-0 ${
                              !formIsPublic ? 'text-violet-600' : 'text-slate-400'
                            }`}
                          />
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              Apenas para mim
                            </p>
                            <p className="text-xs text-slate-500">
                              Visível somente na sua conta
                            </p>
                          </div>
                        </button>
                      </div>
                      {!canEditVisibility && (
                        <p className="mt-1.5 text-xs text-slate-500">
                          Apenas o autor deste comando pode alterar a visibilidade para privado.
                        </p>
                      )}
                    </>
                  );
                })()}
              </div>

              {/* Status (exibido na edição para permitir inativar ou reativar) */}
              {editingCommand && (
                <div>
                  <span className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Status
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setFormIsActive(true)}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        formIsActive
                          ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <CheckCircle2
                        className={`h-4 w-4 mt-0.5 shrink-0 ${
                          formIsActive ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          Ativo
                        </p>
                        <p className="text-xs text-slate-500">
                          Exibido na biblioteca principal e nas categorias
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormIsActive(false)}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        !formIsActive
                          ? 'border-slate-500 bg-slate-100/80 ring-2 ring-slate-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <Archive
                        className={`h-4 w-4 mt-0.5 shrink-0 ${
                          !formIsActive ? 'text-slate-700' : 'text-slate-400'
                        }`}
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          Inativo
                        </p>
                        <p className="text-xs text-slate-500">
                          Guardado apenas na lista separada de Inativos
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* Tags */}
              <div>
                <label
                  htmlFor="sql-form-tags"
                  className="block text-sm font-semibold text-slate-700 mb-1"
                >
                  Tags (separadas por vírgula)
                </label>
                <input
                  id="sql-form-tags"
                  type="text"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  placeholder="Ex.: eSocial, S-1200, folha, divergência"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
                {parsedFormTagsPreview.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {parsedFormTagsPreview.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Descrição */}
              <div>
                <label
                  htmlFor="sql-form-description"
                  className="block text-sm font-semibold text-slate-700 mb-1"
                >
                  Descrição (quando usar o comando)
                </label>
                <textarea
                  id="sql-form-description"
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Explique o cenário de teste, parâmetros que precisam ser ajustados ou o que esta consulta ajuda a validar..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>

              {/* Código SQL */}
              <div>
                <label
                  htmlFor="sql-form-code"
                  className="block text-sm font-semibold text-slate-700 mb-1"
                >
                  Código SQL <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="sql-form-code"
                  required
                  rows={10}
                  spellCheck={false}
                  value={formSqlCode}
                  onChange={(e) => setFormSqlCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Tab') {
                      e.preventDefault();
                      const target = e.currentTarget;
                      const start = target.selectionStart;
                      const end = target.selectionEnd;
                      const updated =
                        formSqlCode.slice(0, start) +
                        '  ' +
                        formSqlCode.slice(end);
                      setFormSqlCode(updated);
                      requestAnimationFrame(() => {
                        target.selectionStart = start + 2;
                        target.selectionEnd = start + 2;
                      });
                    }
                  }}
                  placeholder={`SELECT TOP 100\n  f.Codigo,\n  f.Nome\nFROM dbo.Funcionarios AS f WITH (NOLOCK)\nWHERE f.Situacao = 'A';`}
                  className="w-full rounded-xl border border-slate-300 bg-slate-950 px-3.5 py-3 font-mono text-[13px] leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
                <p className="mt-1 text-xs text-slate-500">
                  A indentação e as quebras de linha são preservadas. Para parâmetros reutilizáveis, use marcadores como{' '}
                  <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
                    WHERE cd_empresa = {'{{empresa}}'}
                  </code>
                  .
                </p>
              </div>

              {/* Tipos dos parâmetros detectados no SQL */}
              {detectedFormParameters.length > 0 && (
                <div className="rounded-xl border border-sky-200/80 bg-sky-50/50 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className="h-4 w-4 text-sky-600" />
                      <span className="text-sm font-semibold text-slate-900">
                        Tipos dos parâmetros
                      </span>
                    </div>
                    <span className="text-xs text-slate-500">
                      {detectedFormParameters.length}{' '}
                      {detectedFormParameters.length === 1
                        ? 'parâmetro detectado'
                        : 'parâmetros detectados'}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {detectedFormParameters.map((param) => {
                      const selectedType =
                        formParameterTypes[param.name] ??
                        getDefaultSqlParameterType(param.name);

                      return (
                        <div
                          key={param.name}
                          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-2"
                        >
                          <div className="flex items-center gap-2">
                            <code className="rounded bg-fuchsia-50 border border-fuchsia-200/80 px-1.5 py-0.5 font-mono text-xs font-semibold text-fuchsia-800">
                              {param.marker}
                            </code>
                            {param.occurrenceCount > 1 && (
                              <span className="text-xs text-slate-500">
                                {param.occurrenceCount} ocorrências
                              </span>
                            )}
                          </div>

                          <select
                            aria-label={`Tipo do parâmetro ${param.name}`}
                            value={selectedType}
                            onChange={(e) =>
                              setFormParameterTypes((prev) => ({
                                ...prev,
                                [param.name]: e.target.value as SqlParameterType,
                              }))
                            }
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 cursor-pointer"
                          >
                            <option value="integer">Número inteiro</option>
                            <option value="competencia">Competência (MM/AAAA)</option>
                            <option value="text">Texto</option>
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCommandModalOpen(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingCommand}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {savingCommand
                    ? 'Salvando...'
                    : editingCommand
                    ? 'Salvar alterações'
                    : 'Salvar comando'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CONFIRMAR EXCLUSÃO DE COMANDO ==================== */}
      {deleteCommandTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-command-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
                <Trash2 className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h2
                  id="delete-command-modal-title"
                  className="text-base font-bold text-slate-900"
                >
                  Excluir comando SQL?
                </h2>
                <p className="text-sm text-slate-600">
                  Tem certeza que deseja excluir o comando{' '}
                  <strong className="text-slate-900">
                    “{deleteCommandTarget.name}”
                  </strong>
                  ? Essa ação não pode ser desfeita.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteCommandTarget(null)}
                disabled={deletingCommand}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDeleteCommand()}
                disabled={deletingCommand}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {deletingCommand ? 'Excluindo...' : 'Confirmar exclusão'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: RENOMEAR CATEGORIA ==================== */}
      {renameTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rename-category-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2
                id="rename-category-modal-title"
                className="text-base font-bold text-slate-900"
              >
                Renomear categoria
              </h2>
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmRenameCategory} className="space-y-4">
              {renameError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                  <span>{renameError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="rename-category-input"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Novo nome da categoria
                </label>
                <input
                  id="rename-category-input"
                  type="text"
                  autoFocus
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
                <p className="mt-1.5 text-xs text-slate-500">
                  A alteração será aplicada automaticamente em todos os comandos vinculados, na navegação e no formulário.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  disabled={renamingCategory}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={renamingCategory}
                  className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60 cursor-pointer"
                >
                  {renamingCategory ? 'Salvando...' : 'Salvar nome'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CONFIRMAR EXCLUSÃO DE CATEGORIA ==================== */}
      {deleteCategoryTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-category-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
                <Trash2 className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h2
                  id="delete-category-modal-title"
                  className="text-base font-bold text-slate-900"
                >
                  Excluir categoria?
                </h2>
                <p className="text-sm text-slate-600">
                  Tem certeza que deseja excluir a categoria{' '}
                  <strong className="text-slate-900">
                    “{deleteCategoryTarget.name}”
                  </strong>
                  ?
                </p>
                {deleteCategoryAffectedCount > 0 ? (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <strong>
                      {deleteCategoryAffectedCount}{' '}
                      {deleteCategoryAffectedCount === 1
                        ? 'comando será afetado'
                        : 'comandos serão afetados'}
                      .
                    </strong>{' '}
                    Ao confirmar,{' '}
                    {deleteCategoryAffectedCount === 1
                      ? 'ele será movido'
                      : 'eles serão movidos'}{' '}
                    para “{UNCATEGORIZED_LABEL}”, preservando o SQL, favoritos, tags e demais dados.
                  </p>
                ) : (
                  <p className="text-xs text-slate-500">
                    Nenhum comando está vinculado a esta categoria.
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteCategoryTarget(null)}
                disabled={deletingCategory}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDeleteCategory()}
                disabled={deletingCategory}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {deletingCategory ? 'Excluindo...' : 'Confirmar exclusão'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
