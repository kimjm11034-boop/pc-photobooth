import { AVAILABLE_CUT_COUNTS, getLayoutsByCutCount } from '../../presets/layouts';
import type { CutCount, LayoutPreset } from '../../types/photobooth';

interface LayoutSelectorProps {
  cutCount: CutCount;
  onChangeCutCount?: (count: CutCount) => void;
  selectedLayoutId: string;
  onSelectLayout: (layoutId: string) => void;
  showCutCountPicker?: boolean;
}

function LayoutMiniPreview({ layout, active }: { layout: LayoutPreset; active: boolean }) {
  const aspect = layout.canvasWidth / layout.canvasHeight;
  const maxW = 42;
  const maxH = 52;
  let w = maxW;
  let h = w / aspect;
  if (h > maxH) {
    h = maxH;
    w = h * aspect;
  }

  return (
    <div className="flex h-14 w-12 shrink-0 items-center justify-center">
      <div
        className={`relative rounded border p-1 transition ${
          active
            ? 'border-violet-300 bg-violet-500/20'
            : 'border-zinc-700 bg-zinc-900'
        }`}
        style={{ width: `${Math.max(22, Math.round(w))}px`, height: `${Math.max(22, Math.round(h))}px` }}
      >
        <div className="relative h-[82%] w-full">
          {layout.slots.map((slot, idx) => (
            <div
              key={idx}
              className={`absolute rounded-[2px] ${
                active ? 'bg-violet-300/90' : 'bg-zinc-500/70'
              }`}
              style={{
                left: `${slot.x * 100}%`,
                top: `${slot.y * 100}%`,
                width: `calc(${slot.w * 100}% - 2px)`,
                height: `calc(${slot.h * 100}% - 2px)`,
                margin: '1px',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function LayoutSelector({
  cutCount,
  onChangeCutCount,
  selectedLayoutId,
  onSelectLayout,
  showCutCountPicker = true,
}: LayoutSelectorProps) {
  const layouts = getLayoutsByCutCount(cutCount);

  return (
    <div className="space-y-4">
      {showCutCountPicker && onChangeCutCount && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-zinc-400">촬영 컷 수 (2 ~ 8장)</p>
            <span className="text-xs font-bold text-violet-300">{cutCount}컷 선택됨</span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {AVAILABLE_CUT_COUNTS.map((count) => {
              const active = cutCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => onChangeCutCount(count)}
                  className={`rounded-xl py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/35'
                      : 'border border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-600 hover:text-white'
                  }`}
                >
                  {count}장
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <p className="text-xs font-semibold text-zinc-400">{cutCount}장 사진 배치 시안</p>
        <div className="space-y-2">
          {layouts.map((layout) => {
            const active = layout.id === selectedLayoutId;
            return (
              <button
                key={layout.id}
                type="button"
                onClick={() => onSelectLayout(layout.id)}
                className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-violet-400 bg-violet-500/15 ring-1 ring-violet-400/40'
                    : 'border-zinc-800 bg-zinc-950/60 hover:border-zinc-600'
                }`}
              >
                <LayoutMiniPreview layout={layout} active={active} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-zinc-100">{layout.name}</p>
                  <p className="mt-0.5 text-[11px] text-zinc-400">{layout.description}</p>
                  <p className="mt-1 font-mono text-[10px] text-zinc-500">
                    {layout.canvasWidth} × {layout.canvasHeight}px
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
