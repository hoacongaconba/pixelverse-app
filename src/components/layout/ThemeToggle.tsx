'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
      title={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
      className="pv-btn-secondary flex h-11 w-11 items-center justify-center rounded-lg"
    >
      {theme === 'dark' ? (
        <Sun className="h-4 w-4 text-[var(--pv-accent-text)]" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-[var(--pv-accent-text)]" aria-hidden="true" />
      )}
    </button>
  );
}
