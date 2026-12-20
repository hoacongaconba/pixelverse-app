'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { WifiOff } from 'lucide-react';
import { ThemeProvider } from '@/hooks/useTheme';
import { AuthProvider } from '@/hooks/useAuth';
import { GameContextProvider } from '@/hooks/useGameContext';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { ScrollToTop } from './ScrollToTop';
import { PwaInstallBanner } from './PwaInstallBanner';
import { Navbar } from './Navbar';
import { MobileBottomNav } from './MobileBottomNav';
import { AiCoachDrawer } from '@/components/ai/AiCoachDrawer';

function OfflineStatusBar() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      className="border-b border-[var(--pv-border)] bg-[var(--pv-surface-2)] px-3 py-2 text-center text-xs font-semibold text-[var(--pv-accent-text)]"
    >
      <span className="inline-flex items-center gap-1.5">
        <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
        Đang ở chế độ ngoại tuyến — 6 tựa game pixel vẫn chơi mượt và tự lưu điểm tạm trên máy.
      </span>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <GameContextProvider>
          <ToastProvider>
            <ScrollToTop />
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[var(--pv-accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[var(--pv-accent-ink)]"
            >
              Chuyển đến nội dung chính
            </a>
            <div className="flex min-h-dvh flex-col">
              <OfflineStatusBar />
              <PwaInstallBanner />
              <Navbar />
              <main
                id="main-content"
                className="mx-auto w-full max-w-7xl flex-1 px-3 pt-5 pb-24 sm:px-6 sm:pt-7 lg:px-8 lg:pb-14"
              >
                {children}
              </main>
              <footer className="hidden border-t border-[var(--pv-border)] bg-[var(--pv-surface)]/40 py-6 lg:block">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-8 pr-48 text-xs text-[var(--pv-muted)]">
                  <div className="flex items-center gap-3">
                    <span className="pv-display text-xs font-bold text-[var(--pv-fg)]">PIXELVERSE</span>
                    <span>•</span>
                    <span>6 tựa game pixel gốc 60 FPS • Offline PWA &amp; Capacitor Mobile</span>
                  </div>
                  <div className="flex items-center gap-4 font-medium">
                    <Link href="/daily" className="hover:text-[var(--pv-fg)]">Daily</Link>
                    <Link href="/studio" className="hover:text-[var(--pv-fg)]">Studio</Link>
                    <Link href="/leaderboard" className="hover:text-[var(--pv-fg)]">Bảng XH</Link>
                    <Link href="/achievements" className="hover:text-[var(--pv-fg)]">Thành tựu</Link>
                  </div>
                </div>
              </footer>
              <MobileBottomNav />
              <AiCoachDrawer />
            </div>
          </ToastProvider>
        </GameContextProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
