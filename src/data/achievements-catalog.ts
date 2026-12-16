export interface AchievementDefinition {
  code: string;
  title: string;
  description: string;
  category: 'general' | 'game' | 'mastery' | 'studio';
  rpBonus: number;
}

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  {
    code: 'first_run',
    title: 'Khởi Động Arcade',
    description: 'Hoàn thành ván chơi đầu tiên bất kỳ trong PixelVerse.',
    category: 'general',
    rpBonus: 50,
  },
  {
    code: 'arcade_explorer',
    title: 'Nhà Thám Hiểm 3 Tựa Game',
    description: 'Ghi điểm ở ít nhất 3 tựa game pixel khác nhau.',
    category: 'general',
    rpBonus: 50,
  },
  {
    code: 'arcade_collector',
    title: 'Chinh Phục Cả 6 Tựa Game',
    description: 'Ghi điểm ở trọn vẹn cả 6 tựa game pixel gốc.',
    category: 'mastery',
    rpBonus: 50,
  },
  {
    code: 'daily_challenger',
    title: 'Chiến Binh Hôm Nay',
    description: 'Hoàn thành một lượt Thử thách Hàng ngày (Daily Seed).',
    category: 'general',
    rpBonus: 50,
  },
  {
    code: 'hard_survivor',
    title: 'Bản Lĩnh Chế Độ Khó',
    description: 'Đạt tối thiểu 500 điểm ở chế độ Hard của bất kỳ game nào.',
    category: 'mastery',
    rpBonus: 50,
  },
  {
    code: 'ten_runs',
    title: 'Khách Quen Phòng Máy',
    description: 'Lưu tổng cộng ít nhất 10 lượt chơi đã hoàn tất.',
    category: 'general',
    rpBonus: 50,
  },
  {
    code: 'serpent_200',
    title: 'Rắn Săn Mồi Khởi Sắc',
    description: 'Đạt từ 200 điểm trở lên trong Neon Serpent DX.',
    category: 'game',
    rpBonus: 50,
  },
  {
    code: 'serpent_500',
    title: 'Bậc Thầy Cổng Neon',
    description: 'Đạt từ 500 điểm trở lên trong Neon Serpent DX.',
    category: 'game',
    rpBonus: 50,
  },
  {
    code: 'astro_wave3',
    title: 'Phi Công Dải Ngân Hà',
    description: 'Đạt từ 600 điểm trở lên trong Astro Blaster 198X.',
    category: 'game',
    rpBonus: 50,
  },
  {
    code: 'astro_boss',
    title: 'Thợ Săn Boss Vũ Trụ',
    description: 'Vượt qua đợt 4 hoặc đạt 1.500 điểm trong Astro Blaster 198X.',
    category: 'game',
    rpBonus: 50,
  },
  {
    code: 'block_1000',
    title: 'Kiến Trúc Sư Khối',
    description: 'Đạt từ 1.000 điểm trở lên trong Block Forge.',
    category: 'game',
    rpBonus: 50,
  },
  {
    code: 'block_3000',
    title: 'Kiện Tướng Xếp Gạch',
    description: 'Đạt từ 3.000 điểm trở lên trong Block Forge.',
    category: 'game',
    rpBonus: 50,
  },
  {
    code: 'dungeon_floor3',
    title: 'Kẻ Sống Sót Hầm Ngục',
    description: 'Tiến tới Tầng 3 trở lên trong Dungeon Dash.',
    category: 'game',
    rpBonus: 50,
  },
  {
    code: 'dungeon_1000',
    title: 'Chúa Tể Kho Báu',
    description: 'Đạt từ 1.000 điểm trở lên trong Dungeon Dash.',
    category: 'game',
    rpBonus: 50,
  },
  {
    code: 'sky_500',
    title: 'Đôi Chân Không Mỏi',
    description: 'Đạt từ 500 điểm trở lên trong Sky Hopper.',
    category: 'game',
    rpBonus: 50,
  },
  {
    code: 'brick_stage3',
    title: 'Người Phá Gạch Nova',
    description: 'Đạt từ 800 điểm hoặc Màn 3 trong Brick Nova.',
    category: 'game',
    rpBonus: 50,
  },
  {
    code: 'pixel_artist',
    title: 'Họa Sĩ Pixel',
    description: 'Sáng tác và lưu tác phẩm đầu tiên trong Pixel Sprite Studio.',
    category: 'studio',
    rpBonus: 50,
  },
  {
    code: 'studio_gallery',
    title: 'Phòng Trưng Bày Cá Nhân',
    description: 'Lưu ít nhất 3 tác phẩm Sprite trong Pixel Sprite Studio.',
    category: 'studio',
    rpBonus: 50,
  },
];
