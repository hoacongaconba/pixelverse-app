'use client';

import type { ReactNode } from 'react';
import { ThemeProvider } from '@/hooks/useTheme';
import { AuthProvider } from '@/hooks/useAuth';
import { GameContextProvider } from '@/hooks/useGameContext';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { ScrollToTop } from './ScrollToTop';
import { PwaInstallBanner } from './PwaInstallBanner';
import { Navbar } from './Navbar';
import { MobileBottomNav } from './MobileBottomNav';
import { AiCoachDrawer } from '@/components/ai/AiCoachDrawer';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <GameContextProvider>
          <ToastProvider>
            <ScrollToTop />
            <div className="flex min-h-screen flex-col">
              <PwaInstallBanner />
              <Navbar />
              <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 md:pb-12">
                {children}
              </main>
              <footer className="hidden border-t border-[var(--pv-border)] py-6 text-center text-xs text-[var(--pv-muted)] md:block">
                PixelVerse Arcade • 6 tựa game pixel gốc • Hoạt động trên Web, Offline PWA &amp; Capacitor Mobile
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
