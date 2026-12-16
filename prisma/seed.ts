import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/lib/server/auth';
import { PRESET_SPRITES } from '../src/data/preset-sprites';
import { evaluateUnlockedAchievements } from '../src/lib/progression/achievements';
import { getDailyChallengeInfo } from '../src/lib/progression/daily';

const prisma = new PrismaClient();

export async function seedDatabase(client: PrismaClient = prisma) {
  const demoPasswordHash = hashPassword('Demo@123456');

  const demoUser = await client.user.upsert({
    where: { email: 'demo@pixelverse.local' },
    update: { isDemo: true, displayName: 'Arcade Demo' },
    create: {
      email: 'demo@pixelverse.local',
      username: 'arcade_demo',
      displayName: 'Arcade Demo',
      passwordHash: demoPasswordHash,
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
    await client.scoreRecord.upsert({
      where: { userId_clientRefId: { userId: demoUser.id, clientRefId: sc.clientRefId } },
      update: {},
      create: {
        userId: demoUser.id,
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
    const sp = await client.pixelSprite.upsert({
      where: { userId_clientRefId: { userId: demoUser.id, clientRefId: preset.id } },
      update: {},
      create: {
        userId: demoUser.id,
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

  await client.userPreference.upsert({
    where: { userId: demoUser.id },
    update: {},
    create: {
      userId: demoUser.id,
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
    await client.achievementUnlock.upsert({
      where: { userId_achievementCode: { userId: demoUser.id, achievementCode: code } },
      update: {},
      create: { userId: demoUser.id, achievementCode: code },
    });
  }

  return demoUser;
}

if (require.main === module) {
  seedDatabase()
    .then((u) => {
      console.log(`Seeded PixelVerse demo user: ${u.email}`);
      return prisma.$disconnect();
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
