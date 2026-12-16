import type { Metadata } from 'next';
import { RegisterClient } from '@/components/features/RegisterClient';

export const metadata: Metadata = {
  title: 'Tạo tài khoản — PixelVerse',
  description: 'Đăng ký tài khoản PixelVerse miễn phí để lưu điểm và Sprite lên Cloud.',
};

export default function RegisterPage() {
  return <RegisterClient />;
}
