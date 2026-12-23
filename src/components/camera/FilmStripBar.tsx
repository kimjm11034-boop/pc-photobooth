import { ArrowRight, RotateCcw, Trash2, CheckCircle2 } from 'lucide-react';
import type { BackgroundPreset, CapturedCut, CutCount } from '../../types/photobooth';

interface FilmStripBarProps {
  cutCount: CutCount;
  cuts: Array<CapturedCut | null>;
  activeSlotIndex: number | null;
  isSegmentationEnabled: boolean;
  backgroundPreset: BackgroundPreset;
  customBgUrl: string | null;
  onSelectRetake: (index: number) => void;
  onResetAll: () => void;
  onProceedToEditor: () => void;
}

export function FilmStripBar({
  cutCount,
  cuts,
  activeSlotIndex,
  isSegmentationEnabled,
  backgroundPreset,
  customBgUrl,
  onSelectRetake,
  onResetAll,
  onProceedToEditor,
}: FilmStripBarProps) {
  const filledCount = cuts.filter(Boolean).length;
  const isComplete = filledCount === cutCount;

  return (
    <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/75 p-4 backdrop-blur-md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-bold text-zinc-100">촬영 현황</h2>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
              isComplete
                ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                : 'bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30'
            }`}
          >
            {isComplete && <CheckCircle2 className="h-3.5 w-3.5" />}
            {filledCount} / {cutCount}장 촬영 완료
          </span>
          <span className="hidden text-xs text-zinc-400 sm:inline">
            마음에 안 드는 컷을 클릭해 해당 컷만 다시 찍을 수 있어요.
          </span>
        </div>

        <div className="flex items-center gap-2">
          {filledCount > 0 && (
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700/80 bg-zinc-950/70 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-rose-500/50 hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              전체 초기화
            </button>
          )}

          <button
            type="button"
            disabled={filledCount === 0}
            onClick={onProceedToEditor}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
              isComplete
                ? 'bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/25 hover:bg-emerald-400'
                : 'bg-zinc-800 text-zinc-100 hover:bg-zinc-700'
            }`}
          >
            <span>{isComplete ? '프레임 편집 & 저장하기' : '현재 컷으로 미리 편집'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 2~8컷 썸네일 슬롯 그리드 */}
      <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-4 md:grid-cols-8">
        {Array.from({ length: cutCount }).map((_, idx) => {
          const cut = cuts[idx] ?? null;
          const isTarget = activeSlotIndex === idx;
          const useCutout = Boolean(cut && isSegmentationEnabled && cut.cutoutDataUrl);

          const bgStyle: React.CSSProperties =
            useCutout && backgroundPreset.id === 'custom-upload' && customBgUrl
              ? {
                  backgroundImage: `url(${customBgUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }
              : useCutout
                ? { background: backgroundPreset.previewCss }
                : {};

          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectRetake(idx)}
              className={`group relative aspect-[4/3] overflow-hidden rounded-xl border-2 text-left transition ${
                isTarget
                  ? 'border-violet-400 ring-2 ring-violet-500/35'
                  : cut
                    ? 'border-zinc-700/80 hover:border-violet-400/70'
                    : 'border-dashed border-zinc-700/70 bg-zinc-950/60 hover:border-zinc-500'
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
                  {/* 다시 찍기 호버 오버레이 */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-zinc-950/65 opacity-0 backdrop-blur-[1px] transition group-hover:opacity-100">
                    <RotateCcw className="h-4 w-4 text-white" />
                    <span className="text-[11px] font-bold text-white">다시 찍기</span>
                  </div>
                </div>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-zinc-500">
                  <span className="text-xs font-bold">{idx + 1}번 컷</span>
                  <span className="text-[10px]">{isTarget ? '촬영 대기' : '비어 있음'}</span>
                </div>
              )}

              {/* 좌측 상단 순번 배지 */}
              <span
                className={`absolute left-1.5 top-1.5 flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-[10px] font-bold ${
                  isTarget
                    ? 'bg-violet-500 text-white'
                    : cut
                      ? 'bg-zinc-950/80 text-zinc-100'
                      : 'bg-zinc-800/80 text-zinc-400'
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
