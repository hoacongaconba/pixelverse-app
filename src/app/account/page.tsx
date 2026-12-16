import type { Metadata } from 'next';
import { AccountClient } from '@/components/features/AccountClient';

export const metadata: Metadata = {
  title: 'Hồ sơ tài khoản — PixelVerse',
  description: 'Xem thống kê Arcade, biểu đồ tiến trình, quản lý Sprite và đồng bộ dữ liệu offline.',
};

export default function AccountPage() {
  return <AccountClient />;
}
