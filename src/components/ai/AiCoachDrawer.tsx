'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bot, Send, X, Sparkles, ArrowRight } from 'lucide-react';
import { useGameContext } from '@/hooks/useGameContext';

interface CoachMessage {
  role: 'user' | 'assistant';
  text: string;
  tips?: string[];
  suggestedGames?: { slug: string; title: string; reason: string }[];
}

const QUICK_PROMPTS = [
  'Nên chơi game nào trước?',
  'Mẹo ghi điểm cao hôm nay',
  'Cách vẽ Skin trong Pixel Studio',
];

export function AiCoachDrawer() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<CoachMessage[]>([
    {
      role: 'assistant',
      text: 'Xin chào! Tôi là Pixel Coach — trợ lý chiến thuật 0 API key của PixelVerse. Hỏi tôi mẹo phá đảo 6 tựa game pixel hoặc cách vẽ Skin nhé.',
    },
  ]);
  const { context } = useGameContext();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setSending(true);
    try {
      const res = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          activeGameSlug: context.activeGameSlug,
          currentBestScore: context.currentBestScore,
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        tips?: string[];
        suggestedGames?: { slug: string; title: string; reason: string }[];
        error?: string;
      };
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', text: data.error || 'Không thể phản hồi lúc này.' },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: data.reply || 'Hãy thử luyện thêm một ván để cải thiện kỷ lục!',
            tips: data.tips,
            suggestedGames: data.suggestedGames,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Bạn đang ngoại tuyến — bạn vẫn có thể chơi offline cả 6 game!' },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Mở trợ lý AI Pixel Coach"
        className="pv-surface fixed right-3 bottom-20 z-30 flex h-12 w-12 items-center justify-center gap-2 rounded-full border-[var(--pv-border-strong)] text-sm font-semibold text-[var(--pv-fg)] transition-colors hover:border-[var(--pv-accent)] sm:right-5 sm:w-auto sm:px-4 lg:bottom-5"
      >
        <span className="relative flex items-center justify-center">
          <Bot className="h-5 w-5 text-[var(--pv-accent-text)]" aria-hidden="true" />
          <span
            className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-[var(--pv-mint)] ring-2 ring-[var(--pv-surface)]"
            aria-hidden="true"
          />
        </span>
        <span className="hidden sm:inline">Pixel Coach</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Trợ lý AI Pixel Coach"
          onClick={() => setOpen(false)}
        >
          <div
            className="pv-surface pv-drawer-in flex h-[100dvh] max-h-[100dvh] w-full max-w-md flex-col border-l border-[var(--pv-border)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[var(--pv-border)] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--pv-accent-soft)] text-[var(--pv-accent-text)]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[var(--pv-fg)]">AI Pixel Coach</h2>
                  <p className="text-xs text-[var(--pv-muted)]">
                    {context.activeGameSlug
                      ? `Đang hỗ trợ: ${context.activeGameSlug}`
                      : 'Tư vấn chiến thuật & gợi ý game'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng Pixel Coach"
                className="flex h-11 w-11 items-center justify-center rounded-lg text-[var(--pv-muted)] hover:bg-[var(--pv-surface-2)] hover:text-[var(--pv-fg)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl p-3.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'ml-8 bg-[var(--pv-accent)] font-medium text-[var(--pv-accent-ink)]'
                      : 'mr-4 border border-[var(--pv-border)] bg-[var(--pv-surface-2)] text-[var(--pv-fg)]'
                  }`}
                >
                  <p>{m.text}</p>
                  {m.tips && m.tips.length > 0 && (
                    <ul className="mt-2.5 list-disc space-y-1 pl-4 text-xs text-[var(--pv-muted)]">
                      {m.tips.map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  )}
                  {m.suggestedGames && m.suggestedGames.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {m.suggestedGames.map((sg) => (
                        <Link
                          key={sg.slug}
                          href={`/play/${sg.slug}`}
                          onClick={() => setOpen(false)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--pv-border)] bg-[var(--pv-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--pv-accent-text)] hover:border-[var(--pv-accent)]"
                        >
                          {sg.title}
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="shrink-0 border-t border-[var(--pv-border)] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
              <div className="mb-2.5 flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => void sendMessage(qp)}
                    className="min-h-[34px] rounded-lg border border-[var(--pv-border)] bg-[var(--pv-surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--pv-fg)] transition-colors hover:border-[var(--pv-accent)]"
                  >
                    {qp}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(input);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={400}
                  placeholder="Hỏi mẹo chơi, phím tắt, cách tăng điểm..."
                  aria-label="Nhập câu hỏi cho Pixel Coach"
                  className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 text-sm text-[var(--pv-fg)] placeholder:text-[var(--pv-muted)]"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  aria-label="Gửi câu hỏi"
                  className="pv-btn-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-lg disabled:opacity-50"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
