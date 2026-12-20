import { z } from 'zod';
import { ALL_GAME_SLUGS } from '@/lib/games/registry';

export const gameSlugSchema = z.enum(
  ALL_GAME_SLUGS as [
    'neon-serpent',
    'astro-blaster',
    'block-forge',
    'dungeon-dash',
    'sky-hopper',
    'brick-nova',
  ],
);

export const rankedModeSchema = z.enum(['normal', 'hard', 'daily']);

const safeTextRegex = /^[^<>]+$/;

const safeDisplayName = z
  .string()
  .transform((s) => s.replace(/[\u0000-\u001F\u007F]/g, '').trim())
  .pipe(
    z
      .string()
      .min(2, 'Tên hiển thị từ 2–40 ký tự')
      .max(40)
      .regex(safeTextRegex, 'Tên hiển thị không được chứa ký tự HTML (< hoặc >)'),
  );

const safeSpriteTitle = z
  .string()
  .transform((s) => s.replace(/[\u0000-\u001F\u007F]/g, '').trim())
  .pipe(
    z
      .string()
      .min(1, 'Đặt tên cho tác phẩm')
      .max(40)
      .regex(safeTextRegex, 'Tên tác phẩm không được chứa ký tự HTML (< hoặc >)'),
  );

export const registerSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').max(120),
  username: z
    .string()
    .trim()
    .min(3, 'Tên người dùng từ 3–24 ký tự')
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/, 'Tên người dùng chỉ gồm chữ, số và dấu gạch dưới'),
  displayName: safeDisplayName,
  password: z
    .string()
    .min(8, 'Mật khẩu tối thiểu 8 ký tự')
    .max(100)
    .regex(/[A-Za-z]/, 'Mật khẩu phải chứa chữ cái')
    .regex(/[0-9]/, 'Mật khẩu phải chứa chữ số'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').max(120),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu').max(100),
});

export const scoreSubmitSchema = z.object({
  gameSlug: gameSlugSchema,
  mode: rankedModeSchema.default('normal'),
  score: z.number().int().min(0).max(5_000_000),
  level: z.number().int().min(1).max(999).default(1),
  durationSec: z.number().int().min(0).max(86_400).default(0),
  dailyKey: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  clientRefId: z.string().trim().min(1).max(80).optional(),
});

const hexPixelSchema = z.string().regex(/^$|^#[0-9a-fA-F]{6}$/);

export const createSpriteSchema = z
  .object({
    title: safeSpriteTitle,
    size: z.union([z.literal(16), z.literal(32)]),
    pixels: z.array(hexPixelSchema),
    category: z.enum(['avatar', 'ship', 'hero', 'art']).default('art'),
    isPublic: z.boolean().default(true),
    clientRefId: z.string().trim().min(1).max(80).optional(),
  })
  .refine((data) => data.pixels.length === data.size * data.size, {
    message: 'Số lượng ô pixel không khớp kích thước đã chọn',
  });

export const updateSpriteSchema = z
  .object({
    title: safeSpriteTitle.optional(),
    pixels: z.array(hexPixelSchema).optional(),
    category: z.enum(['avatar', 'ship', 'hero', 'art']).optional(),
    isPublic: z.boolean().optional(),
  });

export const updatePreferencesSchema = z.object({
  theme: z.enum(['dark', 'light']).optional(),
  crtFilter: z.boolean().optional(),
  soundEnabled: z.boolean().optional(),
  soundVolume: z.number().int().min(0).max(100).optional(),
  controlLayout: z.enum(['auto', 'touch', 'keyboard']).optional(),
  activeAvatarSpriteId: z.string().max(64).nullable().optional(),
  activeShipSpriteId: z.string().max(64).nullable().optional(),
  activeHeroSpriteId: z.string().max(64).nullable().optional(),
});

export const updateProfileSchema = z.object({
  displayName: safeDisplayName,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(100),
  newPassword: z
    .string()
    .min(8, 'Mật khẩu mới tối thiểu 8 ký tự')
    .max(100)
    .regex(/[A-Za-z]/, 'Mật khẩu mới phải chứa chữ cái')
    .regex(/[0-9]/, 'Mật khẩu mới phải chứa chữ số'),
});

export const syncPayloadSchema = z.object({
  scores: z.array(scoreSubmitSchema).max(50).default([]),
  sprites: z.array(createSpriteSchema).max(20).default([]),
});

export const coachRequestSchema = z.object({
  message: z
    .string()
    .transform((s) => s.replace(/[\u0000-\u001F\u007F]/g, ' ').trim())
    .pipe(z.string().min(1, 'Vui lòng nhập câu hỏi').max(400, 'Câu hỏi tối đa 400 ký tự')),
  activeGameSlug: gameSlugSchema.optional(),
  currentBestScore: z.number().int().min(0).max(5_000_000).optional(),
});
