'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Gamepad2, Calendar, Palette, Trophy, Award, User, LogIn } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { ThemeToggle } from './ThemeToggle';
import { CommandSearch } from './CommandSearch';
import { SpritePreview } from '@/components/ui/SpritePreview';

const NAV_ITEMS = [
  { href: '/', label: 'Arcade', icon: Gamepad2 },
  { href: '/daily', label: 'Daily', icon: Calendar },
  { href: '/studio', label: 'Studio', icon: Palette },
  { href: '/leaderboard', label: 'Bảng XH', icon: Trophy },
  { href: '/achievements', label: 'Thành tựu', icon: Award },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, equipped } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--pv-border)] bg-[var(--pv-bg)]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1 px-2.5 sm:px-6 lg:gap-3 lg:px-8">
        <Link
          href="/"
          className="group flex min-h-[44px] min-w-0 items-center gap-1.5 rounded-lg pr-0.5 sm:gap-2.5 lg:pr-2"
          aria-label="Trang chủ PixelVerse"
        >
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--pv-border-strong)] bg-[var(--pv-surface)] shadow-sm transition-colors group-hover:border-[var(--pv-accent)] sm:h-9 sm:w-9">
            <Gamepad2 className="h-4 w-4 text-[var(--pv-accent-text)] sm:h-5 sm:w-5" aria-hidden="true" />
            <span
              className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[var(--pv-mint)] ring-2 ring-[var(--pv-bg)]"
              aria-hidden="true"
            />
          </span>
          <span className="pv-display truncate text-[11px] font-bold text-[var(--pv-fg)] sm:text-base lg:text-lg">
            PIXELVERSE
          </span>
        </Link>

        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center gap-1 rounded-xl border border-[var(--pv-border)] bg-[var(--pv-surface)]/80 p-1 lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--pv-accent-soft)] text-[var(--pv-accent-text)] ring-1 ring-inset ring-[var(--pv-accent-ring)]'
                    : 'text-[var(--pv-muted)] hover:bg-[var(--pv-surface-2)] hover:text-[var(--pv-fg)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <CommandSearch />
          <ThemeToggle />
          {user ? (
            <Link
              href="/account"
              className="pv-btn-secondary flex min-h-[44px] items-center gap-2 rounded-lg px-2 text-xs sm:px-3 sm:text-sm"
            >
              {equipped.avatar ? (
                <SpritePreview
                  pixels={equipped.avatar.pixels}
                  size={equipped.avatar.size}
                  displaySize={24}
                  label={`Avatar ${user.displayName}`}
                  className="rounded"
                />
              ) : (
                <User className="h-4 w-4 text-[var(--pv-mint)]" aria-hidden="true" />
              )}
              <span className="hidden max-w-[110px] truncate sm:inline">{user.displayName}</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="pv-btn-tonal inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-xs sm:gap-2 sm:px-3.5 sm:text-sm"
            >
              <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Đăng nhập</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
