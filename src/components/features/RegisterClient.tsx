'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserPlus, CheckCircle2, Circle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';
import { SocialAuthButtons } from '@/components/auth/SocialAuthButtons';
import type { PublicOAuthProvider } from '@/lib/server/oauth';

export function RegisterClient({ enabledProviders = [] }: { enabledProviders?: PublicOAuthProvider[] }) {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const { pushToast } = useToast();

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const checks = useMemo(
    () => [
      { label: 'Ít nhất 8 ký tự', ok: password.length >= 8 },
      { label: 'Chứa chữ cái (A–Z / a–z)', ok: /[A-Za-z]/.test(password) },
      { label: 'Chứa chữ số (0–9)', ok: /[0-9]/.test(password) },
      { label: 'Chứa ký tự đặc biệt hoặc chữ hoa', ok: /[A-Z!@#$%^&*]/.test(password) },
    ],
    [password],
  );
  const strength = checks.filter((c) => c.ok).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, username, displayName, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Đăng ký thất bại.');
        return;
      }
      await refreshUser();
      pushToast('Tạo tài khoản thành công! Chào mừng đến PixelVerse.', 'success');
      router.push('/account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg">
      <form onSubmit={(e) => void handleSubmit(e)} className="pv-surface space-y-4 rounded-3xl p-6 sm:p-8">
        <h1 className="pv-heading text-2xl text-[var(--pv-fg)]">Tạo tài khoản PixelVerse</h1>
        <p className="text-sm text-[var(--pv-muted)]">
          Miễn phí 100% — lưu bảng xếp hạng, thành tựu và bộ sưu tập Pixel Sprite trên Cloud.
        </p>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--pv-danger)]/40 bg-[var(--pv-danger-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--pv-danger)]"
          >
            {error}
          </div>
        )}

        <SocialAuthButtons providers={enabledProviders} intent="register" />

        <label className="block text-xs font-semibold text-[var(--pv-muted)]">
          Tên hiển thị
          <input
            type="text"
            autoComplete="name"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Ví dụ: Minh Khôi"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 text-sm text-[var(--pv-fg)]"
          />
        </label>

        <label className="block text-xs font-semibold text-[var(--pv-muted)]">
          Tên người dùng (username)
          <input
            type="text"
            autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="pixel_hero_01"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 text-sm text-[var(--pv-fg)]"
          />
        </label>

        <label className="block text-xs font-semibold text-[var(--pv-muted)]">
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ban@example.com"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 text-sm text-[var(--pv-fg)]"
          />
        </label>

        <label className="block text-xs font-semibold text-[var(--pv-muted)]">
          Mật khẩu
          <div className="relative mt-1">
            <input
              type={showPw ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 8 ký tự gồm chữ và số"
              className="min-h-[44px] w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] pr-11 pl-3 text-sm text-[var(--pv-fg)]"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="absolute top-0 right-0 flex h-11 w-11 items-center justify-center text-[var(--pv-muted)] hover:text-[var(--pv-fg)]"
            >
              {showPw ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </label>

        <div className="space-y-2">
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`h-1.5 rounded-full transition-colors ${
                  strength >= step
                    ? strength >= 3
                      ? 'bg-[var(--pv-mint)]'
                      : 'bg-[var(--pv-accent)]'
                    : 'bg-[var(--pv-surface-2)]'
                }`}
              />
            ))}
          </div>
          <ul className="grid grid-cols-1 gap-1 text-[11px] text-[var(--pv-muted)] sm:grid-cols-2">
            {checks.map((c) => (
              <li key={c.label} className="flex items-center gap-1.5">
                {c.ok ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--pv-mint)]" aria-hidden="true" />
                ) : (
                  <Circle className="h-3.5 w-3.5 shrink-0 opacity-40" aria-hidden="true" />
                )}
                <span>{c.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="pv-btn-primary inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl text-sm disabled:opacity-50"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          {submitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản ngay'}
        </button>

        <p className="text-center text-xs text-[var(--pv-muted)]">
          Đã có tài khoản?{' '}
          <Link href="/login" className="font-semibold text-[var(--pv-accent-text)] hover:underline">
            Đăng nhập
          </Link>
        </p>
      </form>
    </div>
  );
}
