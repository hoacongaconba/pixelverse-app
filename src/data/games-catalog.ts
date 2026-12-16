import type { GameSlug } from '@/lib/pixel-engine/types';

export type GameCategory = 'arcade' | 'shooter' | 'puzzle' | 'roguelike' | 'platformer';

export interface GameCatalogItem {
  slug: GameSlug;
  title: string;
  tagline: string;
  description: string;
  category: GameCategory;
  categoryLabel: string;
  difficulty: 1 | 2 | 3;
  difficultyLabel: string;
  accentHex: string;
  skinSlot: 'none' | 'ship' | 'hero';
  rpBenchmark: number;
  controlsSummary: string;
  tips: string[];
  coverMatrix: string[];
}

function buildMatrix(rows: string[], legend: Record<string, string>): string[] {
  const out: string[] = [];
  for (let r = 0; r < 16; r++) {
    const line = rows[r] ?? '................';
    for (let c = 0; c < 16; c++) {
      const ch = line[c] ?? '.';
      out.push(legend[ch] ?? '');
    }
  }
  return out;
}

const SERPENT_COVER = buildMatrix(
  [
    '................',
    '..BBBBBBBBBBBB..',
    '.B............B.',
    '.B..GGGGGG....B.',
    '.B..G....G....B.',
    '.B..G.RR.G....B.',
    '.B..G....GG...B.',
    '.B..G.....G...B.',
    '.B..GGGGGGG...B.',
    '.B........G...B.',
    '.B..YYYY..G...B.',
    '.B..Y..Y..GG..B.',
    '.B........GG..B.',
    '.B............B.',
    '..BBBBBBBBBBBB..',
    '................',
  ],
  { B: '#1E293B', G: '#10B981', R: '#F43F5E', Y: '#F59E0B' },
);

const ASTRO_COVER = buildMatrix(
  [
    '................',
    '...R........R...',
    '..RRR..PP..RRR..',
    '...R..PPPP..R...',
    '.......PP.......',
    '.......CC.......',
    '.......CC.......',
    '................',
    '.......WW.......',
    '......WWWW......',
    '.....WWCCWW.....',
    '....YYWWWWYY....',
    '...YYYYYYYYYY...',
    '....YY.OO.YY....',
    '.......OO.......',
    '................',
  ],
  { R: '#F43F5E', P: '#A855F7', C: '#38BDF8', W: '#F8FAFC', Y: '#F59E0B', O: '#EF4444' },
);

const BLOCK_COVER = buildMatrix(
  [
    '................',
    '.....PPPP.......',
    '....PPPPPP......',
    '.....PPPP.......',
    '................',
    '........CCCC....',
    '........CCCC....',
    '................',
    '..OOOO..........',
    '..OOOO..GGGG....',
    '..OOOO..GGGG....',
    '..RRRR..GGGGGG..',
    '..RRRRYYYYGGGG..',
    '..RRRRYYYYBBBB..',
    '..RRRRYYYYBBBB..',
    '................',
  ],
  { P: '#A855F7', C: '#38BDF8', O: '#F59E0B', G: '#10B981', R: '#EF4444', Y: '#FACC15', B: '#3B82F6' },
);

const DUNGEON_COVER = buildMatrix(
  [
    'SSSSSSSSSSSSSSSS',
    'S..............S',
    'S..YYYY....DD..S',
    'S..Y..Y...DDDD.S',
    'S..YYYY...D..D.S',
    'S.........D..D.S',
    'S....GGGG......S',
    'S...GGWWGG.....S',
    'S...GGGGGG..RR.S',
    'S....GGGG..RRRRS',
    'S..........R..RS',
    'S..OO..........S',
    'S.OYYO.........S',
    'S..OO..........S',
    'S..............S',
    'SSSSSSSSSSSSSSSS',
  ],
  { S: '#334155', Y: '#FACC15', D: '#10B981', G: '#34D399', W: '#F8FAFC', R: '#F43F5E', O: '#D97706' },
);

const SKY_COVER = buildMatrix(
  [
    '...........YYY..',
    '..........YYYYY.',
    '...........YYY..',
    '................',
    '.....YY.........',
    '....YYYY........',
    '.....YY.........',
    '...OOOO.........',
    '...OOWO....PP...',
    '...OOOO...PPPP..',
    '...OOOO.........',
    '..........RR....',
    '.........RRRR...',
    'GGGGGGGGGGGGGGGG',
    'DDDDDDDDDDDDDDDD',
    'DDDDDDDDDDDDDDDD',
  ],
  { Y: '#FACC15', O: '#F59E0B', W: '#F8FAFC', P: '#A855F7', R: '#F43F5E', G: '#10B981', D: '#1E293B' },
);

const BRICK_COVER = buildMatrix(
  [
    '................',
    '.RRR.RRR.RRR.RR.',
    '.RRR.RRR.RRR.RR.',
    '.OOO.YYY.OOO.OO.',
    '.OOO.YYY.OOO.OO.',
    '.GGG.GGG.CCC.GG.',
    '.GGG.GGG.CCC.GG.',
    '................',
    '.......WW.......',
    '.......WW.......',
    '................',
    '................',
    '....OOOOOOOO....',
    '....OYYYYYYO....',
    '................',
    '................',
  ],
  { R: '#F43F5E', O: '#F59E0B', Y: '#FACC15', G: '#10B981', C: '#38BDF8', W: '#F8FAFC' },
);

export const GAMES_CATALOG: GameCatalogItem[] = [
  {
    slug: 'neon-serpent',
    title: 'Neon Serpent DX',
    tagline: 'Rắn săn mồi Neon với Dash, Combo và Cổng dịch chuyển',
    description:
      'Phiên bản nâng cấp chuẩn arcade của trò rắn săn mồi cổ điển: giữ nút Hành động để tăng tốc Dash, ăn mồi vàng nhân điểm Combo và vượt mê cung cổng dịch chuyển ở cấp cao.',
    category: 'arcade',
    categoryLabel: 'Arcade',
    difficulty: 1,
    difficultyLabel: 'Dễ tiếp cận',
    accentHex: '#10B981',
    skinSlot: 'none',
    rpBenchmark: 1200,
    controlsSummary: 'Mũi tên / WASD di chuyển • Giữ Space/A để Dash tăng tốc',
    tips: [
      'Ăn liên tiếp trong 4.5 giây để cộng dồn hệ số Combo tăng điểm nhanh.',
      'Từ cấp 2 xuất hiện cổng dịch chuyển màu xanh giúp thoát góc kẹt an toàn.',
      'Chế độ Zen cho phép xuyên tường để luyện phản xạ thoải mái.',
    ],
    coverMatrix: SERPENT_COVER,
  },
  {
    slug: 'astro-blaster',
    title: 'Astro Blaster 198X',
    tagline: 'Bắn phi thuyền không gian, nâng cấp Laser & hạ Boss mỗi 3 đợt',
    description:
      'Điều khiển chiến cơ pixel xuyên qua các đội hình tàu địch, nhặt đạn đôi, tia laser xuyên giáp, khiên năng lượng và đánh bại Boss lớn. Hỗ trợ mang Skin phi thuyền tự vẽ từ Pixel Studio!',
    category: 'shooter',
    categoryLabel: 'Bắn súng',
    difficulty: 2,
    difficultyLabel: 'Trung bình',
    accentHex: '#F43F5E',
    skinSlot: 'ship',
    rpBenchmark: 3000,
    controlsSummary: 'Mũi tên / WASD lái tàu • Giữ Space/A bắn đạn',
    tips: [
      'Ưu tiên nhặt hộp Khiên (xanh dương) trước đợt Boss thứ 3, 6, 9.',
      'Tia Laser (tím) gây gấp đôi sát thương giúp phá Boss cực nhanh.',
      'Vào Pixel Studio vẽ tàu mới và gắn làm Skin Phi thuyền để lái ngay trong game.',
    ],
    coverMatrix: ASTRO_COVER,
  },
  {
    slug: 'block-forge',
    title: 'Block Forge',
    tagline: 'Xếp gạch SRS có Ghost Piece, Hold & Combo phá hàng',
    description:
      'Cơ chế xếp gạch 7-bag công bằng chuẩn hiện đại: bóng rơi Ghost Piece định vị chính xác, nút Hold giữ khối chiến thuật, Hard Drop tức thì và nhân điểm khi ăn 4 dòng liên tiếp.',
    category: 'puzzle',
    categoryLabel: 'Giải đố',
    difficulty: 2,
    difficultyLabel: 'Trung bình',
    accentHex: '#A855F7',
    skinSlot: 'none',
    rpBenchmark: 4000,
    controlsSummary: 'Trái/Phải dịch khối • Lên xoay • Xuống rơi nhanh • Space thả cứng • Shift giữ khối',
    tips: [
      'Luôn giữ 1 cột rỗng bên rìa cho thanh chữ I để ăn 4 dòng (Tetris) nhận 800×cấp điểm.',
      'Dùng nút Giữ (Shift/B) để cất khối I hoặc T cho tình huống giải cứu.',
    ],
    coverMatrix: BLOCK_COVER,
  },
  {
    slug: 'dungeon-dash',
    title: 'Dungeon Dash',
    tagline: 'Hầm ngục Roguelike sinh màn theo seed, tìm khóa & lướt Dash',
    description:
      'Thám hiểm các tầng hầm ngục vô tận: thu thập chìa khóa mở cửa thoát hiểm, mở rương kho báu, căn nhịp bẫy gai và dùng kỹ năng Dash lướt xuyên nguy hiểm. Hỗ trợ Skin nhân vật Hero tự vẽ!',
    category: 'roguelike',
    categoryLabel: 'Hầm ngục',
    difficulty: 3,
    difficultyLabel: 'Thử thách',
    accentHex: '#F59E0B',
    skinSlot: 'hero',
    rpBenchmark: 2200,
    controlsSummary: 'Mũi tên / WASD di chuyển 8 hướng • Space/Shift lướt Dash bất tử ngắn',
    tips: [
      'Khi đang Dash bạn miễn nhiễm sát thương trong tích tắc — dùng để vượt bẫy gai đang bật.',
      'Mở đủ 3 rương kho báu trước khi qua cửa để tích lũy Combo tối đa.',
    ],
    coverMatrix: DUNGEON_COVER,
  },
  {
    slug: 'sky-hopper',
    title: 'Sky Hopper',
    tagline: 'Chạy nhảy vượt địa hình pixel với Double Jump & ngày đêm động',
    description:
      'Bứt tốc không ngừng trên đường chân trời pixel chuyển cảnh Ngày → Hoàng hôn → Đêm Neon. Nhảy kép vượt chướng ngại vật bay, gom 8 đồng xu liên tiếp để tự kích hoạt Khiên bảo vệ!',
    category: 'platformer',
    categoryLabel: 'Đi cảnh',
    difficulty: 1,
    difficultyLabel: 'Dễ tiếp cận',
    accentHex: '#38BDF8',
    skinSlot: 'hero',
    rpBenchmark: 2000,
    controlsSummary: 'Lên / Space nhảy & nhảy kép • Xuống / Shift đáp nhanh',
    tips: [
      'Thu thập 8 đồng xu liên tiếp sẽ tự động nhận thêm 1 lớp Khiên chống va chạm.',
      'Giữ phím Xuống lúc đang trên không để hạ cánh gấp khi gặp chướng ngại vật sát nhau.',
    ],
    coverMatrix: SKY_COVER,
  },
  {
    slug: 'brick-nova',
    title: 'Brick Nova',
    tagline: 'Phá gạch 8 màn thiết kế tay, gạch nổ & nhân 3 bóng',
    description:
      '8 màn phá gạch pixel sắc nét với gạch 2 lớp giáp, gạch thuốc nổ phá chuỗi vùng lân cận và 3 vật phẩm quyền năng: Nhân 3 bóng, Mở rộng thanh đỡ và Bóng lửa xuyên gạch.',
    category: 'arcade',
    categoryLabel: 'Arcade',
    difficulty: 2,
    difficultyLabel: 'Trung bình',
    accentHex: '#F97316',
    skinSlot: 'none',
    rpBenchmark: 2600,
    controlsSummary: 'Trái/Phải di chuyển thanh đỡ • Space / Lên phóng bóng',
    tips: [
      'Đón bóng ở rìa thanh đỡ để tạo góc xiên sắc, đưa bóng lên sau hàng gạch giáp.',
      'Nhắm vào gạch vàng (gạch nổ) để thổi bay cả cụm gạch xung quanh cùng lúc.',
    ],
    coverMatrix: BRICK_COVER,
  },
];

export function getGameCatalogItem(slug: string): GameCatalogItem | null {
  return GAMES_CATALOG.find((g) => g.slug === slug) ?? null;
}
