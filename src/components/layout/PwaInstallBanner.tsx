'use client';

import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  if (!deferredPrompt || dismissed) return null;

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  return (
    <div className="border-b border-[var(--pv-border)] bg-[var(--pv-surface)] px-4 py-2">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 text-xs sm:text-sm">
        <span className="text-[var(--pv-fg)]">
          Cài đặt <strong>PixelVerse</strong> thành ứng dụng để chơi offline 6 tựa game pixel ngay ngoài màn hình chính.
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleInstall}
            className="pv-btn-primary inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 text-xs"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Cài đặt App
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Ẩn thông báo cài đặt"
            className="rounded p-1.5 text-[var(--pv-muted)] hover:text-[var(--pv-fg)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
