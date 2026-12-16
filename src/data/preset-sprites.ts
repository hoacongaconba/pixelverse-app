export interface PresetSprite {
  id: string;
  title: string;
  category: 'avatar' | 'ship' | 'hero' | 'art';
  size: 16;
  pixels: string[];
}

function fromAscii(rows: string[], map: Record<string, string>): string[] {
  const out: string[] = [];
  for (let r = 0; r < 16; r++) {
    const line = rows[r] ?? '................';
    for (let c = 0; c < 16; c++) {
      out.push(map[line[c] ?? '.'] ?? '');
    }
  }
  return out;
}

export const PRESET_SPRITES: PresetSprite[] = [
  {
    id: 'preset-starfighter',
    title: 'Chiến Cơ Hoàng Kim',
    category: 'ship',
    size: 16,
    pixels: fromAscii(
      [
        '.......YY.......',
        '......YYYY......',
        '......YWWY......',
        '.....YWCCWY.....',
        '.....YWCCWY.....',
        '....YYWWWWYY....',
        '...YYYWWWWYYY...',
        '..YYYYWWWWYYYY..',
        '.YYYYYWWWWYYYYY.',
        '.YY.YYWWWWYY.YY.',
        '....YYYYYYYY....',
        '.....YYOOYY.....',
        '......OOOO......',
        '......O..O......',
        '................',
        '................',
      ],
      { Y: '#F59E0B', W: '#F8FAFC', C: '#38BDF8', O: '#EF4444' },
    ),
  },
  {
    id: 'preset-emerald-viper',
    title: 'Phi Thuyền Ngọc Lục',
    category: 'ship',
    size: 16,
    pixels: fromAscii(
      [
        '.......GG.......',
        '......GLLG......',
        '.....GLLLLG.....',
        '.....GLCCLG.....',
        '....GGLCCLG.....',
        '...GGLLLLLLGG...',
        '..GGGLLLLLLGGG..',
        '.GG..GGGGGG..GG.',
        '.G...GLLLLG...G.',
        '.....GGGGGG.....',
        '......GYYG......',
        '.......YY.......',
        '................',
        '................',
        '................',
        '................',
      ],
      { G: '#059669', L: '#34D399', C: '#38BDF8', Y: '#FACC15' },
    ),
  },
  {
    id: 'preset-cyber-knight',
    title: 'Hiệp Sĩ Neon',
    category: 'hero',
    size: 16,
    pixels: fromAscii(
      [
        '.....CCCCCC.....',
        '....CBBBBBBC....',
        '....CBWWWWBC....',
        '....CBBBBBBC....',
        '.....CCCCCC.....',
        '....GGGGGGGG....',
        '...GGYYYYYYGG...',
        '...GGGGGGGGGG...',
        '...GG.GGGG.GG...',
        '......GGGG......',
        '.....GG..GG.....',
        '.....GG..GG.....',
        '....YYY..YYY....',
        '................',
        '................',
        '................',
      ],
      { C: '#38BDF8', B: '#1E293B', W: '#F8FAFC', G: '#10B981', Y: '#F59E0B' },
    ),
  },
  {
    id: 'preset-pixel-cat',
    title: 'Mèo Pixel Cam',
    category: 'avatar',
    size: 16,
    pixels: fromAscii(
      [
        '................',
        '...OO......OO...',
        '..OOOO....OOOO..',
        '..OOPO....OPOO..',
        '..OOOOOOOOOOOO..',
        '..OOOOOOOOOOOO..',
        '..OOOKOOOOOKOO..',
        '..OOOOOOOOOOOO..',
        '..OOOOOPOOOOOO..',
        '...OOOOOOOOOO...',
        '....OOOOOOOO....',
        '....OOWWWWOO....',
        '....OOOOOOOO....',
        '.....OO..OO.....',
        '................',
        '................',
      ],
      { O: '#F59E0B', P: '#FB7185', K: '#0F172A', W: '#FEF3C7' },
    ),
  },
  {
    id: 'preset-slime-king',
    title: 'Vua Slime Bạc Hà',
    category: 'hero',
    size: 16,
    pixels: fromAscii(
      [
        '.....Y.YY.Y.....',
        '.....YYYYYY.....',
        '......GGGG......',
        '....GGGGGGGG....',
        '...GGGLLLLGGG...',
        '..GGGGGGGGGGGG..',
        '..GGGKGGGGKGGG..',
        '..GGGWWGGWWGGG..',
        '..GGGGGGGGGGGG..',
        '..GGGGPPPPGGGG..',
        '...GGGGGGGGGG...',
        '....GGGGGGGG....',
        '................',
        '................',
        '................',
        '................',
      ],
      { Y: '#FACC15', G: '#10B981', L: '#6EE7B7', K: '#0F172A', W: '#F8FAFC', P: '#F43F5E' },
    ),
  },
  {
    id: 'preset-arcade-ghost',
    title: 'Bóng Ma Arcade',
    category: 'avatar',
    size: 16,
    pixels: fromAscii(
      [
        '.....PPPPPP.....',
        '...PPPPPPPPPP...',
        '..PPPPPPPPPPPP..',
        '..PPWWPPPPWWPP..',
        '..PPWKPPPPWKPP..',
        '..PPWWPPPPWWPP..',
        '..PPPPPPPPPPPP..',
        '..PPPPPPPPPPPP..',
        '..PPPPPPPPPPPP..',
        '..PPPPPPPPPPPP..',
        '..PP.PPP.PP.PP..',
        '..P...P...P..P..',
        '................',
        '................',
        '................',
        '................',
      ],
      { P: '#A855F7', W: '#F8FAFC', K: '#0F172A' },
    ),
  },
];
