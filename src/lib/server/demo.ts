import { prisma } from './prisma';
import { hashPassword } from './auth';
import { PRESET_SPRITES } from '@/data/preset-sprites';
import { evaluateUnlockedAchievements } from '@/lib/progression/achievements';
import { getDailyChallengeInfo } from '@/lib/progression/daily';

export async function ensureDemoUser() {
  const existing = await prisma.user.findUnique({
    where: { email: 'demo@pixelverse.local' },
    select: {
      id: true,
      email: true,
      username: true,
      displayName: true,
      role: true,
      isDemo: true,
      preference: true,
    },
  });
  if (existing) return existing;

  const created = await prisma.user.create({
    data: {
      email: 'demo@pixelverse.local',
      username: 'arcade_demo',
      displayName: 'Arcade Demo',
      passwordHash: hashPassword('Demo@123456'),
      role: 'USER',
      isDemo: true,
    },
  });

  const daily = getDailyChallengeInfo();
  const sampleScores = [
    { gameSlug: 'neon-serpent', mode: 'normal', score: 640, level: 4, durationSec: 92, clientRefId: 'seed-serpent-1' },
    { gameSlug: 'astro-blaster', mode: 'normal', score: 1780, level: 4, durationSec: 140, clientRefId: 'seed-astro-1' },
    { gameSlug: 'block-forge', mode: 'normal', score: 2450, level: 5, durationSec: 185, clientRefId: 'seed-block-1' },
    { gameSlug: 'dungeon-dash', mode: 'normal', score: 1120, level: 3, durationSec: 110, clientRefId: 'seed-dungeon-1' },
    { gameSlug: 'sky-hopper', mode: 'normal', score: 890, level: 3, durationSec: 75, clientRefId: 'seed-sky-1' },
    { gameSlug: 'brick-nova', mode: 'normal', score: 1340, level: 3, durationSec: 120, clientRefId: 'seed-brick-1' },
    {
      gameSlug: daily.gameSlug,
      mode: 'daily',
      score: 520,
      level: 2,
      durationSec: 65,
      dailyKey: daily.dailyKey,
      clientRefId: `seed-daily-${daily.dailyKey}`,
    },
  ];

  for (const sc of sampleScores) {
    await prisma.scoreRecord.create({
      data: {
        userId: created.id,
        gameSlug: sc.gameSlug,
        mode: sc.mode,
        score: sc.score,
        level: sc.level,
        durationSec: sc.durationSec,
        dailyKey: sc.dailyKey ?? null,
        clientRefId: sc.clientRefId,
      },
    });
  }

  let shipId: string | null = null;
  let heroId: string | null = null;
  let avatarId: string | null = null;

  for (const preset of PRESET_SPRITES) {
    const sp = await prisma.pixelSprite.create({
      data: {
        userId: created.id,
        title: preset.title,
        size: preset.size,
        pixelsJson: JSON.stringify(preset.pixels),
        category: preset.category,
        isPublic: true,
        clientRefId: preset.id,
      },
    });
    if (preset.category === 'ship' && !shipId) shipId = sp.id;
    if (preset.category === 'hero' && !heroId) heroId = sp.id;
    if (preset.category === 'avatar' && !avatarId) avatarId = sp.id;
  }

  const preference = await prisma.userPreference.create({
    data: {
      userId: created.id,
      theme: 'dark',
      crtFilter: false,
      soundEnabled: true,
      soundVolume: 70,
      controlLayout: 'auto',
      activeAvatarSpriteId: avatarId,
      activeShipSpriteId: shipId,
      activeHeroSpriteId: heroId,
    },
  });

  const unlocked = evaluateUnlockedAchievements({
    scores: sampleScores,
    spriteCount: PRESET_SPRITES.length,
  });
  for (const code of unlocked) {
    await prisma.achievementUnlock.create({
      data: { userId: created.id, achievementCode: code },
    });
  }

  return {
    id: created.id,
    email: created.email,
    username: created.username,
    displayName: created.displayName,
    role: created.role,
    isDemo: created.isDemo,
    preference,
  };
}
