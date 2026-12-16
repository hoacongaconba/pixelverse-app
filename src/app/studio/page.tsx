import type { Metadata } from 'next';
import { StudioClient } from '@/components/features/StudioClient';

export const metadata: Metadata = {
  title: 'Pixel Sprite Studio — Vẽ Avatar & Skin | PixelVerse',
  description: 'Vẽ Pixel Art 16×16 và 32×32, xuất ảnh PNG và trang bị làm Skin trong các tựa game PixelVerse.',
};

export default function StudioPage() {
  return <StudioClient />;
}
