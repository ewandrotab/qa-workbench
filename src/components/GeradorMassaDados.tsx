'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Copy,
  RefreshCw,
  User as UserIcon,
  Building2,
} from 'lucide-react';
import {
  formatCNPJ,
  formatCPF,
  formatPIS,
  generateBrazilianName,
  generateCNPJ,
  generateCompanyName,
  generateCPF,
  generatePIS,
  type GenderOption,
} from '@/lib/massaDados';

type FieldId =
  | 'pessoa-nome'
  | 'pessoa-cpf'
  | 'pessoa-pis'
  | 'empresa-nome'
  | 'empresa-cnpj';

async function copyFieldText(text: string): Promise<boolean> {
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

interface CopyableFieldProps {
  id: FieldId;
  label: string;
  value: string;
  mono?: boolean;
  copiedField: FieldId | null;
  onCopy: (id: FieldId, value: string) => void;
}

function CopyableField({
  id,
  label,
  value,
  mono = false,
  copiedField,
  onCopy,
}: CopyableFieldProps) {
  const isCopied = copiedField === id;

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-medium text-slate-700 mb-1.5"
      >
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="text"
          readOnly
          value={value}
          className={`w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none ${
            mono ? 'font-mono tracking-wide' : 'font-medium'
          }`}
        />
        <button
          type="button"
          onClick={() => onCopy(id, value)}
          disabled={!value}
          title={isCopied ? 'Copiado!' : `Copiar ${label}`}
          aria-label={`Copiar ${label}`}
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all cursor-pointer disabled:opacity-40 ${
            isCopied
              ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          {isCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

export function GeradorMassaDados() {
  const [gender, setGender] = useState<GenderOption>('aleatorio');
  const [pessoaPunctuation, setPessoaPunctuation] = useState(false);
  const [empresaPunctuation, setEmpresaPunctuation] = useState(false);

  const [pessoaNome, setPessoaNome] = useState('');
  const [rawCpf, setRawCpf] = useState('');
  const [rawPis, setRawPis] = useState('');

  const [empresaNome, setEmpresaNome] = useState('');
  const [rawCnpj, setRawCnpj] = useState('');

  const [copiedField, setCopiedField] = useState<FieldId | null>(null);

  function gerarPessoa(selectedGender: GenderOption) {
    setPessoaNome(generateBrazilianName(selectedGender));
    setRawCpf(generateCPF(false));
    setRawPis(generatePIS(false));
    setCopiedField(null);
  }

  function gerarEmpresa() {
    setEmpresaNome(generateCompanyName());
    setRawCnpj(generateCNPJ(false));
    setCopiedField(null);
  }

  function gerarTudo() {
    gerarPessoa(gender);
    gerarEmpresa();
  }

  useEffect(() => {
    // Gera massa inicial no cliente após a montagem para evitar divergência de hidratação SSR
    const timer = setTimeout(() => {
      setPessoaNome(generateBrazilianName('aleatorio'));
      setRawCpf(generateCPF(false));
      setRawPis(generatePIS(false));
      setEmpresaNome(generateCompanyName());
      setRawCnpj(generateCNPJ(false));
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  async function handleCopy(id: FieldId, value: string) {
    const ok = await copyFieldText(value);
    if (ok) {
      setCopiedField(id);
      setTimeout(() => {
        setCopiedField((prev) => (prev === id ? null : prev));
      }, 2000);
    }
  }

  function handleChangeGender(newGender: GenderOption) {
    setGender(newGender);
    setPessoaNome(generateBrazilianName(newGender));
    setCopiedField(null);
  }

  const displayCpf = rawCpf
    ? pessoaPunctuation
      ? formatCPF(rawCpf)
      : rawCpf
    : '';
  const displayPis = rawPis
    ? pessoaPunctuation
      ? formatPIS(rawPis)
      : rawPis
    : '';
  const displayCnpj = rawCnpj
    ? empresaPunctuation
      ? formatCNPJ(rawCnpj)
      : rawCnpj
    : '';

  const genderOptions: { value: GenderOption; label: string }[] = [
    { value: 'aleatorio', label: 'Aleatório' },
    { value: 'masculino', label: 'Masculino' },
    { value: 'feminino', label: 'Feminino' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-50/60 via-slate-50 to-slate-100/80 text-base text-slate-900">
      {/* Cabeçalho */}
      <header className="relative bg-slate-900 text-white shadow-lg overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.18),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(56,189,248,0.14),transparent_45%)]"
        />
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="massa-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="white" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#massa-grid)" />
        </svg>

        <div className="relative max-w-[108rem] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25 ring-1 ring-white/20">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2 3.6 3 8 3s8-1 8-3V7M4 7c0 2 3.6 3 8 3s8-1 8-3M4 7c0-2 3.6-3 8-3s8 1 8 3M4 12c0 2 3.6 3 8 3s8-1 8-3" />
              </svg>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Gerador de Massa de Dados
                </h1>
                <span className="hidden md:inline-flex items-center rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-200 ring-1 ring-inset ring-amber-400/30">
                  Dígito Verificador Válido
                </span>
              </div>
              <p className="text-sm sm:text-base text-slate-300 mt-1">
                Geração rápida de dados brasileiros válidos para testes de pessoas e empresas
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
      <main className="flex-1 w-full max-w-[108rem] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        {/* Barra de Ação Global */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={gerarTudo}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-amber-500/20 hover:from-amber-600 hover:to-orange-600 transition-all cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            Gerar Todos os Dados
          </button>
        </div>

        {/* Grid 2 Colunas: PESSOAS e EMPRESAS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Card: PESSOAS */}
          <section className="relative rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-blue-600 to-indigo-500" />
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                  <UserIcon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 leading-none">
                    PESSOAS
                  </h2>
                  <span className="text-xs text-slate-500">
                    Nomes brasileiros, CPF e PIS válidos
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => gerarPessoa(gender)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-blue-700 hover:bg-blue-100 transition-colors cursor-pointer self-start sm:self-auto"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Gerar Pessoa
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Seletor de Gênero */}
              <div>
                <span className="block text-sm font-medium text-slate-700 mb-2">
                  Gênero do nome
                </span>
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1">
                  {genderOptions.map((opt) => {
                    const active = gender === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleChangeGender(opt.value)}
                        className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                          active
                            ? 'bg-white text-blue-700 shadow-xs ring-1 ring-slate-200/80 font-semibold'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <CopyableField
                id="pessoa-nome"
                label="Nome"
                value={pessoaNome}
                copiedField={copiedField}
                onCopy={handleCopy}
              />

              <CopyableField
                id="pessoa-cpf"
                label="CPF"
                value={displayCpf}
                mono
                copiedField={copiedField}
                onCopy={handleCopy}
              />

              <CopyableField
                id="pessoa-pis"
                label="PIS"
                value={displayPis}
                mono
                copiedField={copiedField}
                onCopy={handleCopy}
              />

              <div className="pt-2 border-t border-slate-100">
                <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={pessoaPunctuation}
                    onChange={(e) => setPessoaPunctuation(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  Exibir pontuação (CPF e PIS)
                </label>
              </div>
            </div>
          </section>

          {/* Card: EMPRESAS */}
          <section className="relative rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Building2 className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 leading-none">
                    EMPRESAS
                  </h2>
                  <span className="text-xs text-slate-500">
                    Razão social e CNPJ com dígitos verificadores válidos
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={gerarEmpresa}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer self-start sm:self-auto"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Gerar Empresa
              </button>
            </div>

            <div className="p-6 space-y-5">
              <CopyableField
                id="empresa-nome"
                label="Nome"
                value={empresaNome}
                copiedField={copiedField}
                onCopy={handleCopy}
              />

              <CopyableField
                id="empresa-cnpj"
                label="CNPJ"
                value={displayCnpj}
                mono
                copiedField={copiedField}
                onCopy={handleCopy}
              />

              <div className="pt-2 border-t border-slate-100">
                <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={empresaPunctuation}
                    onChange={(e) => setEmpresaPunctuation(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                  />
                  Exibir pontuação (CNPJ)
                </label>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
