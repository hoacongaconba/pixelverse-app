import type { Metadata } from 'next';
import { AchievementsClient } from '@/components/features/AchievementsClient';

export const metadata: Metadata = {
  title: '18 Thành tựu Pixel — PixelVerse',
  description: 'Mở khóa 18 huy hiệu thành tựu Arcade để tăng điểm Arcade RP.',
};

export default function AchievementsPage() {
  return <AchievementsClient />;
}
