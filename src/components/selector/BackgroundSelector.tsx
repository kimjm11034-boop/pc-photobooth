import { useRef } from 'react';
import { Upload, Check } from 'lucide-react';
import { BACKGROUND_PRESETS } from '../../presets/backgrounds';
import type { BackgroundCategory } from '../../types/photobooth';

interface BackgroundSelectorProps {
  selectedBackgroundId: string;
  onSelectBackground: (id: string) => void;
  customBgUrl: string | null;
  onUploadCustomBg: (file: File) => void;
  memeText: string;
  onChangeMemeText: (text: string) => void;
  isSegmentationEnabled: boolean;
  onEnableSegmentation?: () => void;
}

const CATEGORY_META: Array<{ key: BackgroundCategory; label: string }> = [
  { key: 'solid', label: '단색 스튜디오' },
  { key: 'gradient', label: '그라데이션 & 네온' },
  { key: 'meme', label: '레트로 · 짤 템플릿' },
  { key: 'custom', label: '내 이미지 업로드' },
];

export function BackgroundSelector({
  selectedBackgroundId,
  onSelectBackground,
  customBgUrl,
  onUploadCustomBg,
  memeText,
  onChangeMemeText,
  isSegmentationEnabled,
  onEnableSegmentation,
}: BackgroundSelectorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  return (
    <div className="space-y-4">
      {!isSegmentationEnabled && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <span>배경 테마를 적용하려면 AI 누끼 모드를 켜야 해요.</span>
          {onEnableSegmentation && (
            <button
              type="button"
              onClick={onEnableSegmentation}
              className="shrink-0 rounded-lg bg-amber-400 px-2.5 py-1 font-bold text-zinc-950 transition hover:bg-amber-300"
            >
              누끼 켜기
            </button>
          )}
        </div>
      )}

      {CATEGORY_META.map(({ key, label }) => {
        const items = BACKGROUND_PRESETS.filter((item) => item.category === key);
        if (key === 'custom') {
          const isSelected = selectedBackgroundId === 'custom-upload';
          return (
            <div key={key} className="space-y-2">
              <p className="text-xs font-semibold text-zinc-400">{label}</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl border border-dashed px-3 py-2.5 text-xs font-semibold transition ${
                    isSelected
                      ? 'border-violet-400 bg-violet-500/15 text-violet-200'
                      : 'border-zinc-700 bg-zinc-950/60 text-zinc-300 hover:border-zinc-500 hover:text-white'
                  }`}
                >
                  <Upload className="h-4 w-4" />
                  <span>{customBgUrl ? '다른 배경 이미지로 바꾸기' : '내 PC에서 배경 이미지 선택'}</span>
                </button>
                {customBgUrl && (
                  <button
                    type="button"
                    onClick={() => handleSelect('custom-upload')}
                    className={`relative h-10 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                      isSelected ? 'border-violet-400' : 'border-zinc-700 hover:border-zinc-500'
                    }`}
                    title="업로드한 배경 적용"
                  >
                    <img src={customBgUrl} alt="업로드 배경" className="h-full w-full object-cover" />
                  </button>
                )}
              </div>
            </div>
          );
        }

        return (
          <div key={key} className="space-y-2">
            <p className="text-xs font-semibold text-zinc-400">{label}</p>
            <div className="grid grid-cols-2 gap-2">
              {items.map((preset) => {
                const isSelected = selectedBackgroundId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelect(preset.id)}
                    className={`group relative flex items-center gap-2.5 rounded-xl border p-2 text-left transition ${
                      isSelected
                        ? 'border-violet-400 bg-violet-500/15 ring-1 ring-violet-400/50'
                        : 'border-zinc-800 bg-zinc-950/60 hover:border-zinc-600'
                    }`}
                  >
                    <span
                      className="relative h-8 w-8 shrink-0 rounded-lg border border-white/15 shadow-inner"
                      style={{ background: preset.previewCss }}
                    >
                      {isSelected && (
                        <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/35 text-white">
                          <Check className="h-4 w-4" />
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-zinc-100">
                        {preset.name}
                      </span>
                      {preset.badge && (
                        <span className="mt-0.5 inline-block rounded bg-fuchsia-500/20 px-1.5 py-0.2 text-[10px] font-bold text-fuchsia-300">
                          {preset.badge}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* 뉴스 속보 선택 시 실시간 헤드라인 커스텀 */}
      {selectedBackgroundId === 'meme-news' && (
        <div className="space-y-1.5 rounded-xl border border-rose-500/30 bg-rose-950/20 p-3">
          <label htmlFor="meme-news-headline" className="block text-xs font-semibold text-rose-200">
            뉴스 속보 자막 문구 (실시간 반영)
          </label>
          <input
            id="meme-news-headline"
            type="text"
            maxLength={26}
            value={memeText}
            onChange={(e) => onChangeMemeText(e.target.value)}
            placeholder="오늘도 레전드 표정 경신… 전국 네티즌 들썩"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-rose-400 focus:outline-none"
          />
        </div>
      )}
    </div>
  );
}
