import { GAMES_CATALOG, getGameCatalogItem } from '@/data/games-catalog';
import { getDailyChallengeInfo } from '@/lib/progression/daily';
import type { GameSlug } from '@/lib/pixel-engine/types';

export interface CoachInput {
  message: string;
  activeGameSlug?: GameSlug;
  currentBestScore?: number;
}

export interface CoachReply {
  reply: string;
  tips: string[];
  suggestedGames: { slug: GameSlug; title: string; reason: string }[];
  mode: 'grounded' | 'gemini';
}

export function generateGroundedCoachReply(input: CoachInput): CoachReply {
  const lower = input.message.toLowerCase();
  const matchedGame =
    GAMES_CATALOG.find(
      (g) =>
        lower.includes(g.slug) ||
        lower.includes(g.title.toLowerCase()) ||
        (g.slug === 'neon-serpent' && (lower.includes('rắn') || lower.includes('snake'))) ||
        (g.slug === 'astro-blaster' && (lower.includes('phi thuyền') || lower.includes('bắn'))) ||
        (g.slug === 'block-forge' && (lower.includes('xếp gạch') || lower.includes('tetris'))) ||
        (g.slug === 'dungeon-dash' && (lower.includes('hầm ngục') || lower.includes('dungeon'))) ||
        (g.slug === 'sky-hopper' && (lower.includes('nhảy') || lower.includes('chạy'))) ||
        (g.slug === 'brick-nova' && (lower.includes('phá gạch') || lower.includes('bóng'))),
    ) ?? (input.activeGameSlug ? getGameCatalogItem(input.activeGameSlug) : null);

  if (matchedGame) {
    const scoreNote =
      typeof input.currentBestScore === 'number' && input.currentBestScore > 0
        ? `Kỷ lục hiện tại của bạn ở ${matchedGame.title} là ${input.currentBestScore.toLocaleString('vi-VN')} điểm (mốc 1.000 RP là ${matchedGame.rpBenchmark.toLocaleString('vi-VN')}). `
        : '';

    const related = GAMES_CATALOG.filter((g) => g.slug !== matchedGame.slug)
      .slice(0, 2)
      .map((g) => ({ slug: g.slug, title: g.title, reason: g.tagline }));

    return {
      mode: 'grounded',
      reply: `${scoreNote}Với **${matchedGame.title}**, điều khiển cốt lõi là: ${matchedGame.controlsSummary}. Bạn có thể thử chế độ Hard để nhân 1.5× điểm hoặc luyện nhịp ở Zen trước khi đua bảng xếp hạng.`,
      tips: matchedGame.tips,
      suggestedGames: [
        { slug: matchedGame.slug, title: matchedGame.title, reason: 'Chơi ngay game này' },
        ...related,
      ],
    };
  }

  if (lower.includes('studio') || lower.includes('vẽ') || lower.includes('skin') || lower.includes('avatar')) {
    return {
      mode: 'grounded',
      reply:
        'Trong **Pixel Sprite Studio (/studio)** bạn có thể vẽ nhân vật 16×16 hoặc 32×32 bằng bút, đổ màu, đối xứng X/Y rồi xuất file PNG. Đặc biệt, hãy chọn loại **Skin Phi thuyền** để lái trong Astro Blaster hoặc **Skin Nhân vật Hero** để mang vào Dungeon Dash và Sky Hopper!',
      tips: [
        'Bật chế độ Đối xứng ngang (Mirror X) khi vẽ phi thuyền để hai cánh cân đối trong vài giây.',
        'Lưu sprite lên tài khoản rồi bấm nút Trang bị ngay trong thư viện Studio.',
      ],
      suggestedGames: [
        { slug: 'astro-blaster', title: 'Astro Blaster 198X', reason: 'Hỗ trợ Skin Phi thuyền tự vẽ' },
        { slug: 'dungeon-dash', title: 'Dungeon Dash', reason: 'Hỗ trợ Skin Nhân vật Hero tự vẽ' },
      ],
    };
  }

  if (lower.includes('daily') || lower.includes('hàng ngày') || lower.includes('hôm nay')) {
    const daily = getDailyChallengeInfo();
    const dailyGame = getGameCatalogItem(daily.gameSlug)!;
    return {
      mode: 'grounded',
      reply: `Thử thách Hàng ngày hôm nay (**${daily.dailyKey} UTC**) là **${dailyGame.title}** với seed cố định chung cho mọi người chơi. Bạn được chơi lại không giới hạn trong ngày để lập điểm cao nhất trên bảng xếp hạng ngày!`,
      tips: dailyGame.tips,
      suggestedGames: [{ slug: dailyGame.slug, title: dailyGame.title, reason: 'Tựa game Daily hôm nay' }],
    };
  }

  return {
    mode: 'grounded',
    reply:
      'Chào mừng đến PixelVerse! Nếu bạn muốn khởi động nhẹ nhàng hãy thử **Neon Serpent DX** hoặc **Sky Hopper**; thích hành động kịch tính chọn **Astro Blaster 198X** hoặc **Dungeon Dash**; thích tính toán chiến thuật hãy chơi **Block Forge** và **Brick Nova**.',
    tips: [
      'Nhấn phím P để tạm dừng bất kỳ lúc nào, phím R để chơi lại nhanh khi Game Over.',
      'Hoàn thành thành tựu để cộng thêm +50 Arcade RP vào Bảng xếp hạng Tổng.',
    ],
    suggestedGames: [
      { slug: 'neon-serpent', title: 'Neon Serpent DX', reason: 'Dễ chơi, tốc độ cao' },
      { slug: 'astro-blaster', title: 'Astro Blaster 198X', reason: 'Có Boss & Skin tự vẽ' },
      { slug: 'block-forge', title: 'Block Forge', reason: 'Xếp gạch SRS kinh điển' },
    ],
  };
}

export async function getAiCoachReply(input: CoachInput): Promise<CoachReply> {
  const grounded = generateGroundedCoachReply(input);
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return grounded;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(6000),
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Bạn là Pixel Coach của cổng game PixelVerse. Chỉ dựa trên sự thật sau, trả lời ngắn gọn bằng tiếng Việt (tối đa 3 câu) cho câu hỏi "${input.message}". Dữ liệu thật: ${grounded.reply} Mẹo: ${grounded.tips.join(' | ')}`,
                },
              ],
            },
          ],
        }),
      },
    );
    if (!res.ok) return grounded;
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) return grounded;
    return { ...grounded, reply: text, mode: 'gemini' };
  } catch {
    return grounded;
  }
}
