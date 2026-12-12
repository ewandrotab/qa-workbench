'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeProvider';

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="group"
      aria-label="Selecionar tema da interface"
      className="inline-flex items-center rounded-xl bg-white/10 p-1 ring-1 ring-white/15 backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-pressed={theme === 'light'}
        title="Usar tema claro"
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer bg-white text-slate-900 shadow-sm dark:bg-transparent dark:text-slate-300 dark:shadow-none dark:hover:text-white"
      >
        <Sun className="h-3.5 w-3.5 text-amber-500 dark:text-slate-400" />
        <span>Claro</span>
      </button>
      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-pressed={theme === 'dark'}
        title="Usar tema escuro"
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer text-slate-300 hover:text-white dark:bg-slate-800 dark:text-white dark:shadow-sm dark:ring-1 dark:ring-white/10"
      >
        <Moon className="h-3.5 w-3.5 text-slate-400 dark:text-sky-300" />
        <span>Escuro</span>
      </button>
    </div>
  );
}
