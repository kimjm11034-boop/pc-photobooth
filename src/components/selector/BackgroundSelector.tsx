import { useRef, useState } from 'react';
import { Upload, Check, ClipboardPaste, ImagePlus, MousePointerClick } from 'lucide-react';
import { BACKGROUND_PRESETS, getBackgroundPreset, getPresetPhotoUrl } from '../../presets/backgrounds';
import type { BackgroundCategory, CustomBackgroundItem } from '../../types/photobooth';

interface BackgroundSelectorProps {
  selectedBackgroundId: string;
  onSelectBackground: (id: string) => void;
  customBgItems: CustomBackgroundItem[];
  activeCustomBgId: string | null;
  onSelectCustomBg: (itemId: string) => void;
  onUploadCustomBg: (file: File) => void;
  onPasteClipboardBg: () => void;
  isSegmentationEnabled: boolean;
  onEnableSegmentation?: () => void;
  onOpenMemeEditor?: () => void;
}

type CategoryFilter = 'all' | 'place' | 'meme' | 'solid';

const FILTER_PILLS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: '전체' },
  { id: 'place', label: '장소·상황 (14)' },
  { id: 'meme', label: '방송·짤 (12)' },
  { id: 'solid', label: '단색 (6)' },
];

const CATEGORY_META: Array<{ key: BackgroundCategory; label: string }> = [
  { key: 'place', label: '일상 · 장소 상황극 (14종)' },
  { key: 'meme', label: '방송 · 임팩트 짤 (12종)' },
  { key: 'solid', label: '단색 스튜디오 (6종)' },
];

export function BackgroundSelector({
  selectedBackgroundId,
  onSelectBackground,
  customBgItems,
  activeCustomBgId,
  onSelectCustomBg,
  onUploadCustomBg,
  onPasteClipboardBg,
  isSegmentationEnabled,
  onEnableSegmentation,
  onOpenMemeEditor,
}: BackgroundSelectorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [filter, setFilter] = useState<CategoryFilter>('all');

  const selectedPreset = getBackgroundPreset(selectedBackgroundId);
  const editableZoneCount = selectedPreset.editableZones?.length ?? 0;

  const handleSelect = (id: string) => {
    onSelectBackground(id);
    if (!isSegmentationEnabled && onEnableSegmentation) {
      onEnableSegmentation();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onUploadCustomBg(file);
    handleSelect('custom-upload');
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = Array.from(e.dataTransfer.files).find((f) => f.type.startsWith('image/'));
    if (file) {
      onUploadCustomBg(file);
      handleSelect('custom-upload');
    }
  };

  const isCustomSelected = selectedBackgroundId === 'custom-upload';
  const visibleCategories =
    filter === 'all' ? CATEGORY_META : CATEGORY_META.filter((c) => c.key === filter);

  return (
    <div className="space-y-4">
      {!isSegmentationEnabled && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
          <span>배경·짤을 적용하려면 누끼 모드를 켜세요.</span>
          {onEnableSegmentation && (
            <button
              type="button"
              onClick={onEnableSegmentation}
              className="shrink-0 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold text-white transition hover:bg-amber-600"
            >
              누끼 켜기
            </button>
          )}
        </div>
      )}

      {/* 현재 선택한 짤 템플릿에 편집 가능한 문구/칸이 있을 때 바로가기 안내 배너 */}
      {editableZoneCount > 0 && onOpenMemeEditor && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50/80 px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-sky-900">
              문구·칸 {editableZoneCount}곳 직접 수정 가능!
            </p>
            <p className="text-[11px] font-medium text-sky-700/85">
              화면 위 점선 칸을 클릭하거나 짤 편집에서 수정하세요.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenMemeEditor}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-600 px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-sky-500"
          >
            <MousePointerClick className="h-3.5 w-3.5" />
            문구 편집
          </button>
        </div>
      )}

      {/* 내 이미지 배경 (파일 · 드래그 · Ctrl+V) */}
      <div className="space-y-2">
        <p className="text-[11px] font-extrabold tracking-tight text-slate-500">
          내 이미지 배경 (파일 · 드래그 · Ctrl+V)
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed p-3 transition ${
            isDragging
              ? 'border-violet-500 bg-violet-50'
              : isCustomSelected
                ? 'border-violet-400 bg-violet-50/50'
                : 'border-slate-200 bg-slate-50/70'
          }`}
        >
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <ImagePlus className="h-3.5 w-3.5 text-violet-600" />
            <span>이미지 파일을 끌어다 놓거나 복사해서 바로 붙여넣으세요.</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              파일 선택
            </button>
            <button
              type="button"
              onClick={onPasteClipboardBg}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-2.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-violet-500"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              복사 이미지 복붙
            </button>
          </div>

          {customBgItems.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {customBgItems.map((item) => {
                const active = isCustomSelected && activeCustomBgId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectCustomBg(item.id);
                      handleSelect('custom-upload');
                    }}
                    className={`relative h-10 w-14 overflow-hidden rounded-xl border-2 transition ${
                      active
                        ? 'border-violet-600 ring-2 ring-violet-500/25'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                    title={item.name}
                  >
                    <img src={item.url} alt={item.name} className="h-full w-full object-cover" />
                    {active && (
                      <span className="absolute inset-0 flex items-center justify-center bg-slate-950/35 text-white">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 빠른 카테고리 필터 칩 */}
      <div className="flex flex-wrap gap-1.5">
        {FILTER_PILLS.map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilter(pill.id)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
              filter === pill.id
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* 카테고리별 템플릿 그리드 */}
      {visibleCategories.map(({ key, label }) => {
        const items = BACKGROUND_PRESETS.filter((item) => item.category === key);
        return (
          <div key={key} className="space-y-2">
            <p className="text-[11px] font-extrabold tracking-tight text-slate-500">{label}</p>
            <div className="grid grid-cols-2 gap-2">
              {items.map((preset) => {
                const isSelected = selectedBackgroundId === preset.id;
                const hasZones = (preset.editableZones?.length ?? 0) > 0;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelect(preset.id)}
                    className={`group relative flex items-center gap-2 rounded-xl border p-2 text-left transition ${
                      isSelected
                        ? 'border-violet-500 bg-violet-50/80 ring-1 ring-violet-500/30'
                        : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="relative h-9 w-11 shrink-0 overflow-hidden rounded-lg border border-black/10 shadow-inner"
                      style={preset.photoFile ? undefined : { background: preset.previewCss }}
                    >
                      {preset.photoFile && (
                        <img
                          src={getPresetPhotoUrl(preset.photoFile)}
                          alt={preset.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      )}
                      {isSelected && (
                        <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-slate-950/35 text-white">
                          <Check className="h-4 w-4" />
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-slate-800">
                        {preset.name}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1">
                        {preset.badge && (
                          <span className="inline-block rounded-full bg-violet-100 px-1.5 text-[10px] font-extrabold text-violet-700">
                            {preset.badge}
                          </span>
                        )}
                        {hasZones && (
                          <span className="inline-block rounded-full bg-sky-100 px-1.5 text-[9.5px] font-extrabold text-sky-700">
                            문구수정
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
