import type { Metadata } from 'next';
import { DailyClient } from '@/components/features/DailyClient';

export const metadata: Metadata = {
  title: 'Thử thách Hàng ngày (Daily Seed) — PixelVerse',
  description: 'Thi đấu công bằng trên cùng một hạt giống bản đồ xoay vòng mỗi ngày UTC.',
};

export default function DailyPage() {
  return <DailyClient />;
}
