/**
 * EmployIQ – Dark / Light Mode Toggle Component
 * Manages theme state via document.documentElement.dataset.theme = 'dark' | 'light'
 * Persists theme preference to 'employiq_theme' in localStorage. Light mode is the default.
 */

import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

const STORAGE_KEY = 'employiq_theme';

export default function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'light';
  });

  useEffect(() => {
    try {
      document.documentElement.dataset.theme = theme;
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (err) {
      console.warn('Could not persist theme:', err);
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <button
      onClick={toggleTheme}
      type="button"
      className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition text-xs font-semibold border border-slate-200 cursor-pointer shadow-xs"
      title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
      aria-label="Toggle dark mode"
    >
      <div className="flex items-center gap-2">
        {theme === 'light' ? (
          <Moon className="w-4 h-4 text-slate-600" />
        ) : (
          <Sun className="w-4 h-4 text-amber-400" />
        )}
        <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
      </div>
      <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-200">
        {theme}
      </span>
    </button>
  );
}
