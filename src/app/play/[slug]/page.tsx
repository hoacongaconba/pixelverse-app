import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getGameCatalogItem } from '@/data/games-catalog';
import { PlayClient } from '@/components/features/PlayClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = getGameCatalogItem(slug);
  if (!item) {
    return { title: 'Không tìm thấy game — PixelVerse' };
  }
  return {
    title: `${item.title} — Chơi ngay trên PixelVerse`,
    description: item.description,
  };
}

export default async function PlayGamePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense fallback={<div className="pv-surface h-96 animate-pulse rounded-xl" />}>
      <PlayClient slug={slug} />
    </Suspense>
  );
}
