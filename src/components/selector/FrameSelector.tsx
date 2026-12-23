import { Check } from 'lucide-react';
import { FRAME_PRESETS } from '../../presets/frames';
import type { FrameCategory } from '../../types/photobooth';

interface FrameSelectorProps {
  selectedFrameId: string;
  onSelectFrame: (id: string) => void;
}

const FRAME_CATEGORIES: Array<{ key: FrameCategory; label: string }> = [
  { key: 'classic', label: '클래식 & 필름' },
  { key: 'pattern', label: '파스텔 & 패턴' },
  { key: 'retro', label: 'Y2K · 레트로 · 매거진' },
];

export function FrameSelector({ selectedFrameId, onSelectFrame }: FrameSelectorProps) {
  return (
    <div className="space-y-4">
      {FRAME_CATEGORIES.map(({ key, label }) => {
        const frames = FRAME_PRESETS.filter((f) => f.category === key);
        return (
          <div key={key} className="space-y-2">
            <p className="text-xs font-semibold text-zinc-400">{label}</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {frames.map((frame) => {
                const active = selectedFrameId === frame.id;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => onSelectFrame(frame.id)}
                    className={`flex items-center gap-2.5 rounded-xl border p-2 text-left transition ${
                      active
                        ? 'border-violet-400 bg-violet-500/15 ring-1 ring-violet-400/50'
                        : 'border-zinc-800 bg-zinc-950/60 hover:border-zinc-600'
                    }`}
                  >
                    <span
                      className="relative h-8 w-8 shrink-0 rounded-lg border border-white/20 shadow-inner"
                      style={{ background: frame.previewCss }}
                    >
                      {active && (
                        <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/35 text-white">
                          <Check className="h-4 w-4" />
                        </span>
                      )}
                    </span>
                    <span className="truncate text-xs font-semibold text-zinc-100">
                      {frame.name}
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
