import {
  Camera,
  Frame,
  Image as ImageIcon,
  LayoutGrid,
  Settings2,
  SlidersHorizontal,
  Timer,
  Type,
} from 'lucide-react';
import type { CountdownSeconds } from '../../types/photobooth';

export type InspectorTool = 'background' | 'meme-editor' | 'layout' | 'frame' | 'cutout';

interface FloatingToolDockProps {
  activeTool: InspectorTool;
  onSelectTool: (tool: InspectorTool) => void;
  layerCount: number;
  countdownSetting: CountdownSeconds;
  onCycleCountdown: () => void;
  countdownValue: number | null;
  activeSlotIndex: number | null;
  isRetaking: boolean;
  canShoot: boolean;
  onShoot: () => void;
  filledCount: number;
  cutCount: number;
  onOpenEditor: () => void;
}

/** FigJam 스타일 하단 중앙 플로팅 툴 독 */
export function FloatingToolDock({
  activeTool,
  onSelectTool,
  layerCount,
  countdownSetting,
  onCycleCountdown,
  countdownValue,
  activeSlotIndex,
  isRetaking,
  canShoot,
  onShoot,
  filledCount,
  cutCount,
  onOpenEditor,
}: FloatingToolDockProps) {
  const isCountingDown = countdownValue !== null;
  const isComplete = filledCount === cutCount;

  const toolButtonClass = (tool: InspectorTool) =>
    `relative inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-extrabold transition ${
      activeTool === tool
        ? 'bg-slate-900 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-24px)] max-w-max -translate-x-1/2">
      <div className="flex items-center gap-1 overflow-x-auto rounded-full border border-slate-200/95 bg-white/95 p-1.5 shadow-[0_18px_48px_rgba(15,23,42,0.16)] backdrop-blur-xl">
        <button
          type="button"
          onClick={() => onSelectTool('background')}
          className={toolButtonClass('background')}
        >
          <ImageIcon className="h-3.5 w-3.5" />
          <span>배경·짤</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTool('meme-editor')}
          className={toolButtonClass('meme-editor')}
        >
          <Type className="h-3.5 w-3.5" />
          <span>짤 편집</span>
          {layerCount > 0 && (
            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-500 px-1 text-[10px] font-extrabold text-white">
              {layerCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelectTool('layout')}
          className={toolButtonClass('layout')}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">컷·배치</span>
        </button>

        <div className="mx-1 h-6 w-px shrink-0 bg-slate-200" />

        {/* 타이머 원클릭 순환 버튼 */}
        <button
          type="button"
          onClick={onCycleCountdown}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-2 text-xs font-extrabold text-slate-700 transition hover:bg-slate-200"
          title="카운트다운 타이머 변경 (즉시 / 3초 / 5초)"
        >
          <Timer className="h-3.5 w-3.5 text-slate-500" />
          <span>{countdownSetting === 0 ? '즉시' : `${countdownSetting}초`}</span>
        </button>

        {/* 중앙 메인 셔터 버튼 */}
        <button
          type="button"
          disabled={!canShoot || isCountingDown}
          onClick={onShoot}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-violet-600 px-5 py-2 text-xs font-extrabold text-white shadow-md shadow-violet-600/30 transition hover:bg-violet-500 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Camera className="h-4 w-4" />
          <span>
            {isCountingDown
              ? `${countdownValue}초...`
              : isRetaking && activeSlotIndex !== null
                ? `${activeSlotIndex + 1}컷 재촬영`
                : activeSlotIndex !== null
                  ? `찰칵 (${activeSlotIndex + 1}/${cutCount})`
                  : '촬영 완료'}
          </span>
        </button>

        <div className="mx-1 h-6 w-px shrink-0 bg-slate-200" />

        <button
          type="button"
          onClick={() => onSelectTool('frame')}
          className={toolButtonClass('frame')}
        >
          <Frame className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">프레임</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTool('cutout')}
          className={toolButtonClass('cutout')}
        >
          <Settings2 className="h-3.5 w-3.5" />
          <span className="hidden md:inline">촬영 설정</span>
        </button>

        <button
          type="button"
          disabled={filledCount === 0}
          onClick={onOpenEditor}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition disabled:cursor-not-allowed disabled:opacity-35 ${
            isComplete
              ? 'bg-emerald-500 text-white shadow-sm hover:bg-emerald-600'
              : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>편집·저장</span>
        </button>
      </div>
    </div>
  );
}
