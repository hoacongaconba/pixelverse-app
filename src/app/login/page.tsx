import type { Metadata } from 'next';
import { LoginClient } from '@/components/features/LoginClient';

export const metadata: Metadata = {
  title: 'Đăng nhập — PixelVerse',
  description: 'Đăng nhập hoặc dùng tài khoản Demo 1 chạm để trải nghiệm trọn bộ PixelVerse.',
};

export default function LoginPage() {
  return <LoginClient />;
}
