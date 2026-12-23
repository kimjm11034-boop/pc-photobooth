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
          active ? 'border-violet-500 bg-violet-100/70' : 'border-slate-300 bg-slate-100'
        }`}
        style={{ width: `${Math.max(22, Math.round(w))}px`, height: `${Math.max(22, Math.round(h))}px` }}
      >
        <div className="relative h-[82%] w-full">
          {layout.slots.map((slot, idx) => (
            <div
              key={idx}
              className={`absolute rounded-[2px] ${active ? 'bg-violet-600/85' : 'bg-slate-400/75'}`}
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
            <p className="text-[11px] font-extrabold text-slate-500">촬영 컷 수 (2 ~ 8장)</p>
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-extrabold text-violet-700">
              {cutCount}컷
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {AVAILABLE_CUT_COUNTS.map((count) => {
              const active = cutCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => onChangeCutCount(count)}
                  className={`rounded-xl py-2 text-xs font-extrabold transition ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <p className="text-[11px] font-extrabold text-slate-500">{cutCount}장 사진 배치 시안</p>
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
                    ? 'border-violet-500 bg-violet-50/75 ring-1 ring-violet-500/25'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <LayoutMiniPreview layout={layout} active={active} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-slate-900">{layout.name}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{layout.description}</p>
                  <p className="mt-1 font-mono text-[10px] text-slate-400">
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
