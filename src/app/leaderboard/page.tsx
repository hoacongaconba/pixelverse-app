import type { Metadata } from 'next';
import { LeaderboardClient } from '@/components/features/LeaderboardClient';

export const metadata: Metadata = {
  title: 'Bảng xếp hạng Arcade RP — PixelVerse',
  description: 'Xếp hạng Tổng Arcade RP và điểm cao nhất của từng tựa game pixel.',
};

export default function LeaderboardPage() {
  return <LeaderboardClient />;
}
