import { Check } from 'lucide-react';
import { FRAME_PRESETS } from '../../presets/frames';
import type { FrameCategory } from '../../types/photobooth';

interface FrameSelectorProps {
  selectedFrameId: string;
  onSelectFrame: (id: string) => void;
}

const FRAME_CATEGORIES: Array<{ key: FrameCategory; label: string }> = [
  { key: 'classic', label: '클래식 & 미니멀 (6종)' },
  { key: 'pattern', label: '파스텔 & 패턴 (5종)' },
  { key: 'retro', label: '레트로 · 영수증 · 신문 (5종)' },
];

export function FrameSelector({ selectedFrameId, onSelectFrame }: FrameSelectorProps) {
  return (
    <div className="space-y-4">
      {FRAME_CATEGORIES.map(({ key, label }) => {
        const frames = FRAME_PRESETS.filter((f) => f.category === key);
        return (
          <div key={key} className="space-y-2">
            <p className="text-[11px] font-extrabold text-slate-500">{label}</p>
            <div className="grid grid-cols-2 gap-2">
              {frames.map((frame) => {
                const active = selectedFrameId === frame.id;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => onSelectFrame(frame.id)}
                    className={`flex items-center gap-2 rounded-xl border p-2 text-left transition ${
                      active
                        ? 'border-violet-500 bg-violet-50/80 ring-1 ring-violet-500/30'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="relative h-8 w-8 shrink-0 rounded-lg border border-black/10 shadow-inner"
                      style={{ background: frame.previewCss }}
                    >
                      {active && (
                        <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-slate-950/35 text-white">
                          <Check className="h-4 w-4" />
                        </span>
                      )}
                    </span>
                    <span className="truncate text-xs font-bold text-slate-800">{frame.name}</span>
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
