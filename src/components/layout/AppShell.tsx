'use client';

import { useEffect, useState, type ReactNode } from 'react';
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
            <div className="flex min-h-screen flex-col">
              <OfflineStatusBar />
              <PwaInstallBanner />
              <Navbar />
              <main className="mx-auto w-full max-w-7xl flex-1 px-3 pt-5 pb-24 sm:px-6 sm:pt-6 lg:px-8 lg:pb-12">
                {children}
              </main>
              <footer className="hidden border-t border-[var(--pv-border)] py-6 text-center text-xs text-[var(--pv-muted)] lg:block">
                PixelVerse Arcade • 6 tựa game pixel gốc • Web, Offline PWA &amp; Capacitor Mobile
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
