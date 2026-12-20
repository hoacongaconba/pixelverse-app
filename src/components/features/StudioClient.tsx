'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Pencil,
  Eraser,
  PaintBucket,
  FlipHorizontal2,
  FlipVertical2,
  Undo2,
  Redo2,
  Trash2,
  Download,
  Save,
  Sparkles,
} from 'lucide-react';
import {
  RETRO_PALETTE,
  applyStrokePoint,
  clearStudioDocument,
  createStudioDocument,
  exportSpriteToPngDataUrl,
  floodFillDocument,
  redoDocument,
  undoDocument,
  type StudioDocument,
} from '@/lib/studio/pixel-canvas';
import { PRESET_SPRITES } from '@/data/preset-sprites';
import { useAuth } from '@/hooks/useAuth';
import { useLocalArcadeStore } from '@/hooks/useLocalArcadeStore';
import { useToast } from '@/components/ui/ToastProvider';
import { SpritePreview } from '@/components/ui/SpritePreview';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

type ToolKind = 'pencil' | 'eraser' | 'fill';
type SpriteCategory = 'avatar' | 'ship' | 'hero' | 'art';

interface CloudSpriteItem {
  id: string;
  userId: string;
  title: string;
  size: number;
  pixels: string[];
  category: SpriteCategory;
  isPublic: boolean;
  authorName?: string;
}

export function StudioClient() {
  const { user, refreshUser } = useAuth();
  const { store, addLocalSprite, setSettings } = useLocalArcadeStore();
  const { pushToast } = useToast();

  const [doc, setDoc] = useState<StudioDocument>(() => createStudioDocument(16, PRESET_SPRITES[0].pixels));
  const [tool, setTool] = useState<ToolKind>('pencil');
  const [color, setColor] = useState<string>('#F59E0B');
  const [mirrorX, setMirrorX] = useState<boolean>(true);
  const [mirrorY, setMirrorY] = useState<boolean>(false);
  const [isPointerDown, setIsPointerDown] = useState(false);

  const [title, setTitle] = useState('Chiến Cơ Pixel Của Tôi');
  const [category, setCategory] = useState<SpriteCategory>('ship');
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const [galleryTab, setGalleryTab] = useState<'community' | 'mine'>('community');
  const [cloudSprites, setCloudSprites] = useState<CloudSpriteItem[]>([]);

  const loadSprites = useCallback(async () => {
    try {
      const res = await fetch(`/api/sprites?scope=${galleryTab}`, { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { sprites: CloudSpriteItem[] };
        setCloudSprites(data.sprites ?? []);
      }
    } catch {
      setCloudSprites([]);
    }
  }, [galleryTab]);

  useEffect(() => {
    void loadSprites();
  }, [loadSprites]);

  const paintCell = useCallback(
    (x: number, y: number) => {
      setDoc((prev) => {
        if (tool === 'fill') {
          return floodFillDocument(prev, x, y, color);
        }
        return applyStrokePoint(prev, x, y, tool === 'eraser' ? '' : color, {
          mirrorX,
          mirrorY,
        });
      });
    },
    [tool, color, mirrorX, mirrorY],
  );

  const handleSizeChange = (nextSize: 16 | 32) => {
    setDoc(createStudioDocument(nextSize));
  };

  const handleExportPng = () => {
    const url = exportSpriteToPngDataUrl(doc.pixels, doc.size, doc.size === 16 ? 16 : 10);
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.trim() || 'pixelverse-sprite'}.png`;
    link.click();
    pushToast('Đã tải xuống ảnh PNG sắc nét.', 'success');
  };

  const handleSave = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      pushToast('Vui lòng đặt tên cho tác phẩm trước khi lưu.', 'error');
      return;
    }
    setSaving(true);
    try {
      const localItem = addLocalSprite({
        title: cleanTitle,
        size: doc.size,
        pixels: doc.pixels,
        category,
        isPublic,
        synced: false,
      });

      if (!user) {
        pushToast('Đã lưu Sprite vào máy! Bạn có thể trang bị hoặc đăng nhập để đồng bộ Cloud.', 'success');
        return;
      }

      const res = await fetch('/api/sprites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: cleanTitle,
          size: doc.size,
          pixels: doc.pixels,
          category,
          isPublic,
          clientRefId: localItem.clientRefId,
        }),
      });
      if (res.ok) {
        pushToast('Đã lưu Sprite lên Cloud thành công!', 'success');
        setGalleryTab('mine');
        await loadSprites();
      } else {
        const err = (await res.json()) as { error?: string };
        pushToast(err.error || 'Không thể lưu lên Cloud, đã lưu cục bộ trên máy.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const equipCloudSprite = async (sprite: CloudSpriteItem, slot: 'avatar' | 'ship' | 'hero') => {
    if (!user) {
      pushToast('Đăng nhập để trang bị Sprite cộng đồng lên hồ sơ Cloud.', 'info');
      return;
    }
    const payload =
      slot === 'avatar'
        ? { activeAvatarSpriteId: sprite.id }
        : slot === 'ship'
          ? { activeShipSpriteId: sprite.id }
          : { activeHeroSpriteId: sprite.id };

    const res = await fetch('/api/account/preferences', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refreshUser();
      pushToast(
        slot === 'avatar'
          ? `Đã đặt "${sprite.title}" làm Avatar!`
          : slot === 'ship'
            ? `Đã gắn "${sprite.title}" làm Skin Phi thuyền Astro Blaster!`
            : `Đã gắn "${sprite.title}" làm Skin Hero (Dungeon Dash & Sky Hopper)!`,
        'success',
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="pv-display text-2xl font-bold text-[var(--pv-fg)] sm:text-3xl">
            PIXEL SPRITE STUDIO
          </h1>
          <p className="mt-1.5 text-sm text-[var(--pv-muted)]">
            Vẽ Avatar &amp; Skin nhân vật 16×16 hoặc 32×32, xuất PNG và mang thẳng vào các tựa game PixelVerse.
          </p>
        </div>
        <div className="pv-surface-2 flex items-center gap-1 rounded-xl p-1" role="group" aria-label="Kích thước lưới vẽ">
          <button
            type="button"
            aria-pressed={doc.size === 16}
            onClick={() => handleSizeChange(16)}
            className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold ${
              doc.size === 16
                ? 'pv-btn-tonal'
                : 'text-[var(--pv-muted)] hover:bg-[var(--pv-surface)] hover:text-[var(--pv-fg)]'
            }`}
          >
            Lưới 16×16
          </button>
          <button
            type="button"
            aria-pressed={doc.size === 32}
            onClick={() => handleSizeChange(32)}
            className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold ${
              doc.size === 32
                ? 'pv-btn-tonal'
                : 'text-[var(--pv-muted)] hover:bg-[var(--pv-surface)] hover:text-[var(--pv-fg)]'
            }`}
          >
            Lưới 32×32
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.95fr]">
        {/* Interactive Drawing Workbench */}
        <div className="pv-surface space-y-4 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="Công cụ vẽ">
              <button
                type="button"
                aria-pressed={tool === 'pencil'}
                onClick={() => setTool('pencil')}
                aria-label="Bút vẽ"
                className={`flex h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold ${
                  tool === 'pencil' ? 'pv-btn-tonal' : 'pv-btn-secondary'
                }`}
              >
                <Pencil className="h-4 w-4" aria-hidden="true" /> Bút
              </button>
              <button
                type="button"
                aria-pressed={tool === 'eraser'}
                onClick={() => setTool('eraser')}
                aria-label="Tẩy"
                className={`flex h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold ${
                  tool === 'eraser' ? 'pv-btn-tonal' : 'pv-btn-secondary'
                }`}
              >
                <Eraser className="h-4 w-4" aria-hidden="true" /> Tẩy
              </button>
              <button
                type="button"
                aria-pressed={tool === 'fill'}
                onClick={() => setTool('fill')}
                aria-label="Đổ màu vùng"
                className={`flex h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold ${
                  tool === 'fill' ? 'pv-btn-tonal' : 'pv-btn-secondary'
                }`}
              >
                <PaintBucket className="h-4 w-4" aria-hidden="true" /> Đổ màu
              </button>
              <span className="mx-0.5 hidden h-6 w-px bg-[var(--pv-border)] sm:inline-block" aria-hidden="true" />
              <button
                type="button"
                aria-pressed={mirrorX}
                onClick={() => setMirrorX((v) => !v)}
                aria-label="Đối xứng ngang"
                title="Đối xứng ngang (Mirror X)"
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                  mirrorX ? 'pv-btn-tonal' : 'pv-btn-secondary'
                }`}
              >
                <FlipHorizontal2 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-pressed={mirrorY}
                onClick={() => setMirrorY((v) => !v)}
                aria-label="Đối xứng dọc"
                title="Đối xứng dọc (Mirror Y)"
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                  mirrorY ? 'pv-btn-tonal' : 'pv-btn-secondary'
                }`}
              >
                <FlipVertical2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDoc((d) => undoDocument(d))}
                disabled={doc.past.length === 0}
                aria-label="Hoàn tác"
                className="pv-btn-secondary flex h-11 w-11 items-center justify-center rounded-xl disabled:opacity-40"
              >
                <Undo2 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setDoc((d) => redoDocument(d))}
                disabled={doc.future.length === 0}
                aria-label="Làm lại"
                className="pv-btn-secondary flex h-11 w-11 items-center justify-center rounded-xl disabled:opacity-40"
              >
                <Redo2 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                aria-label="Xóa trắng bảng vẽ"
                className="pv-btn-secondary flex h-11 w-11 items-center justify-center rounded-xl text-[var(--pv-danger)] hover:border-[var(--pv-danger)]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Pixel Grid with subtle transparency checkerboard */}
          <div
            data-testid="pixel-studio-grid"
            onPointerUp={() => setIsPointerDown(false)}
            onPointerLeave={() => setIsPointerDown(false)}
            onPointerCancel={() => setIsPointerDown(false)}
            className="pv-checkerboard mx-auto grid aspect-square w-full max-w-[min(92vw,440px)] select-none overflow-hidden rounded-xl border border-[var(--pv-border-strong)] shadow-inner"
            style={{
              gridTemplateColumns: `repeat(${doc.size}, minmax(0, 1fr))`,
              touchAction: 'none',
            }}
          >
            {doc.pixels.map((cellColor, idx) => {
              const x = idx % doc.size;
              const y = Math.floor(idx / doc.size);
              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Ô ${x + 1},${y + 1}`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setIsPointerDown(true);
                    paintCell(x, y);
                  }}
                  onPointerEnter={() => {
                    if (isPointerDown && tool !== 'fill') paintCell(x, y);
                  }}
                  style={{ backgroundColor: cellColor || 'transparent' }}
                  className="border-[0.5px] border-white/[0.06] focus:outline-none"
                />
              );
            })}
          </div>

          {/* Retro Swatches */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs text-[var(--pv-muted)]">
              <span className="font-semibold">Bảng màu Retro</span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-3.5 w-3.5 rounded border border-white/25"
                  style={{ backgroundColor: color }}
                  aria-hidden="true"
                />
                <span className="pv-tabular font-semibold text-[var(--pv-fg)]">{color}</span>
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-10 sm:gap-1.5">
              {RETRO_PALETTE.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => {
                    setColor(swatch);
                    if (tool === 'eraser') setTool('pencil');
                  }}
                  aria-pressed={color === swatch}
                  aria-label={`Chọn màu ${swatch}`}
                  style={{ backgroundColor: swatch }}
                  className={`min-h-[44px] w-full rounded-lg border transition-transform sm:min-h-[36px] ${
                    color === swatch
                      ? 'scale-105 border-white ring-2 ring-[var(--pv-accent)]'
                      : 'border-white/15 hover:scale-105'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Save, Export & Presets */}
        <div className="space-y-4">
          <div className="pv-surface space-y-4 rounded-2xl p-5">
            <div className="flex items-center gap-4">
              <div className="pv-checkerboard flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-[var(--pv-border)]">
                <SpritePreview pixels={doc.pixels} size={doc.size} displaySize={64} label="Xem trước Sprite" />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <label className="block text-xs font-semibold text-[var(--pv-muted)]">
                  Tên tác phẩm
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={40}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 text-sm text-[var(--pv-fg)]"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[var(--pv-muted)]">
                Phân loại sử dụng
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SpriteCategory)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 text-sm text-[var(--pv-fg)]"
                >
                  <option value="ship">Skin Phi thuyền (Astro)</option>
                  <option value="hero">Skin Nhân vật Hero</option>
                  <option value="avatar">Avatar Hồ sơ</option>
                  <option value="art">Tác phẩm trưng bày</option>
                </select>
              </label>

              <label className="flex min-h-[44px] cursor-pointer items-center gap-2 self-end rounded-xl border border-[var(--pv-border)] bg-[var(--pv-surface-2)] px-3 text-xs font-semibold text-[var(--pv-fg)]">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="h-4 w-4 accent-[var(--pv-accent)]"
                />
                Chia sẻ cộng đồng
              </label>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={saving}
                className="pv-btn-primary inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm disabled:opacity-50"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                {saving ? 'Đang lưu...' : user ? 'Lưu lên Cloud' : 'Lưu vào máy'}
              </button>
              <button
                type="button"
                onClick={handleExportPng}
                className="pv-btn-secondary inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 text-sm"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Xuất PNG
              </button>
            </div>
          </div>

          {/* Preset Templates */}
          <div className="pv-surface rounded-2xl p-5">
            <h2 className="text-sm font-bold text-[var(--pv-fg)]">Mẫu khởi đầu (bấm để nạp vào bảng vẽ)</h2>
            <div className="mt-3 grid grid-cols-3 gap-2.5">
              {PRESET_SPRITES.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => {
                    setDoc(createStudioDocument(16, sp.pixels));
                    setTitle(sp.title);
                    setCategory(sp.category);
                  }}
                  className="pv-surface-2 flex flex-col items-center gap-1.5 rounded-xl p-2.5 text-center transition-colors hover:border-[var(--pv-accent)]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#080B16]">
                    <SpritePreview pixels={sp.pixels} size={16} displaySize={40} label={sp.title} />
                  </div>
                  <span className="line-clamp-1 text-xs font-semibold text-[var(--pv-fg)]">{sp.title}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Saved & Community Gallery */}
      <section className="pv-surface space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="pv-heading flex items-center gap-2 text-lg text-[var(--pv-fg)]">
            <Sparkles className="h-5 w-5 text-[var(--pv-accent-text)]" aria-hidden="true" />
            Thư viện Sprite &amp; Trang bị vào Game
          </h2>
          <div className="pv-surface-2 flex gap-1 rounded-xl p-1" role="tablist" aria-label="Nguồn thư viện Sprite">
            <button
              type="button"
              role="tab"
              aria-selected={galleryTab === 'community'}
              onClick={() => setGalleryTab('community')}
              className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold ${
                galleryTab === 'community'
                  ? 'pv-btn-tonal'
                  : 'text-[var(--pv-muted)] hover:bg-[var(--pv-surface)] hover:text-[var(--pv-fg)]'
              }`}
            >
              Cộng đồng
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={galleryTab === 'mine'}
              onClick={() => setGalleryTab('mine')}
              className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold ${
                galleryTab === 'mine'
                  ? 'pv-btn-tonal'
                  : 'text-[var(--pv-muted)] hover:bg-[var(--pv-surface)] hover:text-[var(--pv-fg)]'
              }`}
            >
              Của tôi
            </button>
          </div>
        </div>

        {cloudSprites.length === 0 && store.sprites.length === 0 ? (
          <p className="text-sm text-[var(--pv-muted)]">
            Chưa có Sprite nào trong mục này. Hãy vẽ và bấm Lưu để tạo tác phẩm đầu tiên!
          </p>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {cloudSprites.map((sp) => (
              <div key={sp.id} className="pv-surface-2 flex flex-col gap-3 rounded-xl p-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#080B16]">
                    <SpritePreview pixels={sp.pixels} size={sp.size} displaySize={44} label={sp.title} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-[var(--pv-fg)]">{sp.title}</div>
                    <div className="truncate text-xs text-[var(--pv-muted)]">
                      {sp.authorName || 'Cộng đồng'} • {sp.size}×{sp.size}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => void equipCloudSprite(sp, 'avatar')}
                    className="pv-btn-secondary min-h-[44px] rounded-lg px-1 text-[11px]"
                  >
                    Avatar
                  </button>
                  <button
                    type="button"
                    onClick={() => void equipCloudSprite(sp, 'ship')}
                    className="pv-btn-secondary min-h-[44px] rounded-lg px-1 text-[11px]"
                  >
                    Phi thuyền
                  </button>
                  <button
                    type="button"
                    onClick={() => void equipCloudSprite(sp, 'hero')}
                    className="pv-btn-secondary min-h-[44px] rounded-lg px-1 text-[11px]"
                  >
                    Hero
                  </button>
                </div>
              </div>
            ))}

            {!user &&
              store.sprites.map((sp) => (
                <div key={sp.clientRefId} className="pv-surface-2 flex flex-col gap-3 rounded-xl p-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#080B16]">
                      <SpritePreview pixels={sp.pixels} size={sp.size} displaySize={44} label={sp.title} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-[var(--pv-fg)]">{sp.title}</div>
                      <div className="text-xs text-[var(--pv-muted)]">Lưu trên máy</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSettings({ localEquippedShipId: sp.clientRefId });
                        pushToast(`Đã gắn "${sp.title}" làm Skin Phi thuyền (local)!`, 'success');
                      }}
                      className="pv-btn-secondary min-h-[44px] rounded-lg text-[11px]"
                    >
                      Dùng Phi thuyền
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSettings({ localEquippedHeroId: sp.clientRefId });
                        pushToast(`Đã gắn "${sp.title}" làm Skin Hero (local)!`, 'success');
                      }}
                      className="pv-btn-secondary min-h-[44px] rounded-lg text-[11px]"
                    >
                      Dùng Hero
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmClear}
        title="Xóa trắng bảng vẽ?"
        description="Toàn bộ các ô màu hiện tại sẽ được làm trống (bạn vẫn có thể bấm Hoàn tác để khôi phục)."
        confirmLabel="Xóa trắng"
        destructive
        onConfirm={() => {
          setDoc((d) => clearStudioDocument(d));
          setConfirmClear(false);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
