import { useState } from 'react';
import { Image as ImageIcon, LayoutGrid, Frame } from 'lucide-react';
import type { CutCount } from '../../types/photobooth';
import { BackgroundSelector } from './BackgroundSelector';
import { LayoutSelector } from './LayoutSelector';
import { FrameSelector } from './FrameSelector';

type PanelTab = 'background' | 'layout' | 'frame';

interface ControlPanelProps {
  cutCount: CutCount;
  onChangeCutCount: (count: CutCount) => void;
  selectedLayoutId: string;
  onSelectLayout: (id: string) => void;
  selectedBackgroundId: string;
  onSelectBackground: (id: string) => void;
  customBgUrl: string | null;
  onUploadCustomBg: (file: File) => void;
  memeText: string;
  onChangeMemeText: (text: string) => void;
  selectedFrameId: string;
  onSelectFrame: (id: string) => void;
  isSegmentationEnabled: boolean;
  onEnableSegmentation: () => void;
}

const TABS: Array<{ id: PanelTab; label: string; icon: typeof ImageIcon }> = [
  { id: 'background', label: '배경 테마', icon: ImageIcon },
  { id: 'layout', label: '컷·배치', icon: LayoutGrid },
  { id: 'frame', label: '프레임', icon: Frame },
];

export function ControlPanel({
  cutCount,
  onChangeCutCount,
  selectedLayoutId,
  onSelectLayout,
  selectedBackgroundId,
  onSelectBackground,
  customBgUrl,
  onUploadCustomBg,
  memeText,
  onChangeMemeText,
  selectedFrameId,
  onSelectFrame,
  isSegmentationEnabled,
  onEnableSegmentation,
}: ControlPanelProps) {
  const [activeTab, setActiveTab] = useState<PanelTab>('background');

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/75 backdrop-blur-md">
      {/* 탭 헤더 */}
      <div className="grid grid-cols-3 gap-1 border-b border-zinc-800 p-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                active
                  ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/30'
                  : 'text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 탭 본문 */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'background' && (
          <BackgroundSelector
            selectedBackgroundId={selectedBackgroundId}
            onSelectBackground={onSelectBackground}
            customBgUrl={customBgUrl}
            onUploadCustomBg={onUploadCustomBg}
            memeText={memeText}
            onChangeMemeText={onChangeMemeText}
            isSegmentationEnabled={isSegmentationEnabled}
            onEnableSegmentation={onEnableSegmentation}
          />
        )}

        {activeTab === 'layout' && (
          <LayoutSelector
            cutCount={cutCount}
            onChangeCutCount={onChangeCutCount}
            selectedLayoutId={selectedLayoutId}
            onSelectLayout={onSelectLayout}
            showCutCountPicker
          />
        )}

        {activeTab === 'frame' && (
          <FrameSelector
            selectedFrameId={selectedFrameId}
            onSelectFrame={onSelectFrame}
          />
        )}
      </div>
    </aside>
  );
}
