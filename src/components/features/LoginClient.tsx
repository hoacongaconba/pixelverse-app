'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, LogIn, Zap, Gamepad2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';

export function LoginClient() {
  const router = useRouter();
  const { refreshUser, loginDemo } = useAuth();
  const { pushToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Đăng nhập thất bại.');
        return;
      }
      await refreshUser();
      pushToast('Đăng nhập thành công!', 'success');
      router.push('/account');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    setSubmitting(true);
    try {
      const ok = await loginDemo();
      if (ok) {
        pushToast('Đã đăng nhập tài khoản Arcade Demo!', 'success');
        router.push('/account');
      } else {
        setError('Không thể kích hoạt tài khoản Demo lúc này.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
      <div className="pv-surface flex flex-col justify-between rounded-2xl p-6 sm:p-8">
        <div className="space-y-4">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--pv-surface-2)]">
            <Gamepad2 className="h-6 w-6 text-[var(--pv-accent-text)]" aria-hidden="true" />
          </span>
          <h1 className="pv-display text-2xl font-bold text-[var(--pv-fg)]">
            CHÀO MỪNG TRỞ LẠI PIXELVERSE
          </h1>
          <p className="text-sm leading-relaxed text-[var(--pv-muted)]">
            Lưu điểm cao lên bảng xếp hạng toàn cầu, mở khóa 18 thành tựu Arcade RP và đồng bộ Skin Phi thuyền / Hero bạn tự vẽ trên cả Web &amp; App di động.
          </p>
        </div>

        <div className="mt-6 space-y-2.5 border-t border-[var(--pv-border)] pt-5">
          <p className="text-xs font-semibold text-[var(--pv-muted)]">
            Muốn trải nghiệm ngay không cần nhập mật khẩu?
          </p>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleDemo()}
            className="pv-btn-secondary flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl text-sm"
          >
            <Zap className="h-4 w-4 text-[var(--pv-accent-text)]" aria-hidden="true" />
            Vào nhanh bằng Tài khoản Demo (1 chạm)
          </button>
        </div>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="pv-surface space-y-4 rounded-2xl p-6 sm:p-8">
        <h2 className="text-xl font-bold text-[var(--pv-fg)]">Đăng nhập</h2>

        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs font-semibold text-red-400">
            {error}
          </div>
        )}

        <label className="block text-xs font-semibold text-[var(--pv-muted)]">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ban@example.com"
            className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 text-sm text-[var(--pv-fg)]"
          />
        </label>

        <label className="block text-xs font-semibold text-[var(--pv-muted)]">
          Mật khẩu
          <div className="relative mt-1">
            <input
              type={showPw ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              className="min-h-[44px] w-full rounded-lg border border-[var(--pv-border)] bg-[var(--pv-bg)] pr-11 pl-3 text-sm text-[var(--pv-fg)]"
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

        <button
          type="submit"
          disabled={submitting}
          className="pv-btn-primary inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl text-sm disabled:opacity-50"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          {submitting ? 'Đang xử lý...' : 'Đăng nhập'}
        </button>

        <p className="text-center text-xs text-[var(--pv-muted)]">
          Chưa có tài khoản?{' '}
          <Link href="/register" className="font-semibold text-[var(--pv-accent-text)] hover:underline">
            Đăng ký miễn phí
          </Link>
        </p>
      </form>
    </div>
  );
}
