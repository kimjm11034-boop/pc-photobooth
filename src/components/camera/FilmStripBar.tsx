import { ArrowRight, RotateCcw, Trash2, CheckCircle2 } from 'lucide-react';
import { getBackgroundPreset, getPresetPhotoUrl } from '../../presets/backgrounds';
import type { CapturedCut, CustomBackgroundItem, CutCount } from '../../types/photobooth';

interface FilmStripBarProps {
  cutCount: CutCount;
  cuts: Array<CapturedCut | null>;
  activeSlotIndex: number | null;
  customBgItems: CustomBackgroundItem[];
  onSelectRetake: (index: number) => void;
  onResetAll: () => void;
  onProceedToEditor: () => void;
}

/** Apple Photo Booth 스타일 하단 필름 릴 (각 컷이 자신의 배경·누끼 스타일을 독립 표시) */
export function FilmStripBar({
  cutCount,
  cuts,
  activeSlotIndex,
  customBgItems,
  onSelectRetake,
  onResetAll,
  onProceedToEditor,
}: FilmStripBarProps) {
  const filledCount = cuts.filter(Boolean).length;
  const isComplete = filledCount === cutCount;

  return (
    <div className="mt-3 border-t border-slate-100 pt-3">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
              isComplete
                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                : 'bg-violet-50 text-violet-700 ring-1 ring-violet-200'
            }`}
          >
            {isComplete && <CheckCircle2 className="h-3.5 w-3.5" />}
            {filledCount} / {cutCount}장 촬영 완료
          </span>
          <span className="hidden text-xs font-medium text-slate-400 sm:inline">
            컷마다 다른 배경·짤로 찍고 편집 화면에서 컷별로 따로 수정할 수 있어요
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {filledCount > 0 && (
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3 w-3" />
              초기화
            </button>
          )}

          <button
            type="button"
            disabled={filledCount === 0}
            onClick={onProceedToEditor}
            className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs font-extrabold transition disabled:cursor-not-allowed disabled:opacity-35 ${
              isComplete
                ? 'bg-slate-900 text-white shadow-sm hover:bg-slate-800'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <span>{isComplete ? '컷별 편집 · 저장' : '미리 편집'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 sm:grid-cols-4 md:grid-cols-8">
        {Array.from({ length: cutCount }).map((_, idx) => {
          const cut = cuts[idx] ?? null;
          const isTarget = activeSlotIndex === idx;
          const cutBg = cut ? getBackgroundPreset(cut.style.backgroundId) : null;
          const cutCustomUrl = cut?.style.customBgId
            ? customBgItems.find((i) => i.id === cut.style.customBgId)?.url ?? customBgItems[0]?.url ?? null
            : customBgItems[0]?.url ?? null;
          const useCutout = Boolean(cut && cut.style.isSegmentationEnabled && cut.cutoutDataUrl);

          const bgStyle: React.CSSProperties =
            useCutout && cutBg?.id === 'custom-upload' && cutCustomUrl
              ? {
                  backgroundImage: `url(${cutCustomUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }
              : useCutout && cutBg?.photoFile
                ? {
                    backgroundImage: `url(${getPresetPhotoUrl(cutBg.photoFile)})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }
                : useCutout && cutBg
                  ? { background: cutBg.previewCss }
                  : {};

          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectRetake(idx)}
              className={`group relative aspect-[4/3] overflow-hidden rounded-xl border-2 text-left transition ${
                isTarget
                  ? 'border-violet-500 bg-violet-50/60 ring-2 ring-violet-500/25'
                  : cut
                    ? 'border-slate-200 hover:border-violet-400'
                    : 'border-dashed border-slate-200 bg-slate-50/80 hover:border-slate-300'
              }`}
              title={cut ? `${idx + 1}번 컷 다시 찍기` : `${idx + 1}번 컷 선택`}
            >
              {cut ? (
                <div className="relative h-full w-full" style={bgStyle}>
                  <img
                    src={useCutout && cut.cutoutDataUrl ? cut.cutoutDataUrl : cut.rawDataUrl}
                    alt={`${idx + 1}번 촬영 컷`}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-slate-950/60 opacity-0 backdrop-blur-[1px] transition group-hover:opacity-100">
                    <RotateCcw className="h-3.5 w-3.5 text-white" />
                    <span className="text-[10px] font-bold text-white">다시 찍기</span>
                  </div>
                </div>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center text-slate-400">
                  <span className={`text-[11px] font-extrabold ${isTarget ? 'text-violet-600' : ''}`}>
                    {idx + 1}컷
                  </span>
                  <span className="text-[9.5px] font-medium">{isTarget ? '대기 중' : '비어있음'}</span>
                </div>
              )}

              <span
                className={`absolute left-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-md px-1 text-[9.5px] font-extrabold ${
                  isTarget
                    ? 'bg-violet-600 text-white'
                    : cut
                      ? 'bg-slate-900/75 text-white'
                      : 'bg-slate-200/90 text-slate-500'
                }`}
              >
                {idx + 1}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
