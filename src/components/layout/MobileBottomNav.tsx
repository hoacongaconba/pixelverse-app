'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Gamepad2, Calendar, Palette, Trophy, User } from 'lucide-react';

const MOBILE_TABS = [
  { href: '/', label: 'Arcade', icon: Gamepad2 },
  { href: '/daily', label: 'Daily', icon: Calendar },
  { href: '/studio', label: 'Studio', icon: Palette },
  { href: '/leaderboard', label: 'Xếp hạng', icon: Trophy },
  { href: '/account', label: 'Hồ sơ', icon: User },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Điều hướng di động"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--pv-border)] bg-[var(--pv-bg)]/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-md lg:hidden"
    >
      <div className="grid grid-cols-5">
        {MOBILE_TABS.map((tab) => {
          const active = tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                active ? 'text-[var(--pv-accent-text)]' : 'text-[var(--pv-muted)] hover:text-[var(--pv-fg)]'
              }`}
            >
              {active && (
                <span
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-[var(--pv-accent)]"
                  aria-hidden="true"
                />
              )}
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
