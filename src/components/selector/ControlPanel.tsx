import { Image as ImageIcon, LayoutGrid, Type } from 'lucide-react';
import type {
  BackgroundPreset,
  CustomBackgroundItem,
  CustomMemeTemplate,
  CutCount,
  MemeOverlayLayer,
  PasteTargetMode,
} from '../../types/photobooth';
import type { InspectorTool } from '../camera/FloatingToolDock';
import { BackgroundSelector } from './BackgroundSelector';
import { LayoutSelector } from './LayoutSelector';
import { MemeTemplateEditor } from './MemeTemplateEditor';

interface ControlPanelProps {
  activeTool: InspectorTool;
  onSelectTool: (tool: InspectorTool) => void;
  cutCount: CutCount;
  onChangeCutCount: (count: CutCount) => void;
  selectedLayoutId: string;
  onSelectLayout: (id: string) => void;
  backgroundPreset: BackgroundPreset;
  selectedBackgroundId: string;
  onSelectBackground: (id: string) => void;
  customBgItems: CustomBackgroundItem[];
  activeCustomBgId: string | null;
  onSelectCustomBg: (itemId: string) => void;
  onUploadCustomBg: (file: File) => void;
  onPasteClipboardBg: () => void;
  memeFields: Record<string, string>;
  onChangeMemeField: (fullKey: string, value: string) => void;
  onResetMemeField: (fullKey: string) => void;
  selectedZoneKey: string | null;
  onSelectZoneKey: (key: string | null) => void;
  selectedLayerId: string | null;
  onSelectLayerId: (id: string | null) => void;
  isSegmentationEnabled: boolean;
  onEnableSegmentation: () => void;
  memeLayers: MemeOverlayLayer[];
  onAddTextLayer: () => void;
  onUpdateLayer: (id: string, patch: Partial<MemeOverlayLayer>) => void;
  onDeleteLayer: (id: string) => void;
  onClearLayers: () => void;
  onUploadStickerFile: (file: File) => void;
  onPasteStickerClipboard: () => void;
  pasteTargetMode: PasteTargetMode;
  onChangePasteTargetMode: (mode: PasteTargetMode) => void;
  savedTemplates: CustomMemeTemplate[];
  activeSavedTemplateId: string | null;
  onSaveTemplate: (name: string, overwriteId?: string | null) => void;
  onLoadTemplate: (templateId: string) => void;
  onDeleteTemplate: (templateId: string) => void;
}

const TOOL_META: Record<InspectorTool, { title: string; subtitle: string; icon: typeof ImageIcon }> = {
  background: {
    title: '배경 · 짤 선택',
    subtitle: '단색 스튜디오, 12종 짤, 내 이미지 배경',
    icon: ImageIcon,
  },
  'meme-editor': {
    title: '짤 템플릿 편집기',
    subtitle: '문구 · 이미지 파일 · 복붙 스티커 · 내 짤 저장',
    icon: Type,
  },
  layout: {
    title: '컷 수 · 사진 배치',
    subtitle: '2~8장 컷 수 및 레이아웃 시안 선택',
    icon: LayoutGrid,
  },
};

export function ControlPanel({
  activeTool,
  onSelectTool,
  cutCount,
  onChangeCutCount,
  selectedLayoutId,
  onSelectLayout,
  backgroundPreset,
  selectedBackgroundId,
  onSelectBackground,
  customBgItems,
  activeCustomBgId,
  onSelectCustomBg,
  onUploadCustomBg,
  onPasteClipboardBg,
  memeFields,
  onChangeMemeField,
  onResetMemeField,
  selectedZoneKey,
  onSelectZoneKey,
  selectedLayerId,
  onSelectLayerId,
  isSegmentationEnabled,
  onEnableSegmentation,
  memeLayers,
  onAddTextLayer,
  onUpdateLayer,
  onDeleteLayer,
  onClearLayers,
  onUploadStickerFile,
  onPasteStickerClipboard,
  pasteTargetMode,
  onChangePasteTargetMode,
  savedTemplates,
  activeSavedTemplateId,
  onSaveTemplate,
  onLoadTemplate,
  onDeleteTemplate,
}: ControlPanelProps) {
  const meta = TOOL_META[activeTool];
  const HeaderIcon = meta.icon;

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-[24px] border border-slate-200/90 bg-white shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
      <div className="border-b border-slate-100 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <HeaderIcon className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">{meta.title}</h2>
            <p className="text-[11px] font-medium text-slate-400">{meta.subtitle}</p>
          </div>
        </div>

        {/* 3개 핵심 도구 탭 */}
        <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
          {(
            [
              ['background', '배경·짤'],
              ['meme-editor', '짤편집'],
              ['layout', '컷·배치'],
            ] as Array<[InspectorTool, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTool(id)}
              className={`rounded-lg py-1.5 text-xs font-extrabold transition ${
                activeTool === id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {activeTool === 'background' && (
          <BackgroundSelector
            selectedBackgroundId={selectedBackgroundId}
            onSelectBackground={onSelectBackground}
            customBgItems={customBgItems}
            activeCustomBgId={activeCustomBgId}
            onSelectCustomBg={onSelectCustomBg}
            onUploadCustomBg={onUploadCustomBg}
            onPasteClipboardBg={onPasteClipboardBg}
            isSegmentationEnabled={isSegmentationEnabled}
            onEnableSegmentation={onEnableSegmentation}
            onOpenMemeEditor={() => onSelectTool('meme-editor')}
          />
        )}

        {activeTool === 'meme-editor' && (
          <MemeTemplateEditor
            backgroundPreset={backgroundPreset}
            memeFields={memeFields}
            onChangeMemeField={onChangeMemeField}
            onResetMemeField={onResetMemeField}
            selectedZoneKey={selectedZoneKey}
            onSelectZoneKey={onSelectZoneKey}
            selectedLayerId={selectedLayerId}
            onSelectLayerId={onSelectLayerId}
            layers={memeLayers}
            onAddTextLayer={onAddTextLayer}
            onUpdateLayer={onUpdateLayer}
            onDeleteLayer={onDeleteLayer}
            onClearLayers={onClearLayers}
            onUploadStickerFile={onUploadStickerFile}
            onPasteStickerClipboard={onPasteStickerClipboard}
            pasteTargetMode={pasteTargetMode}
            onChangePasteTargetMode={onChangePasteTargetMode}
            savedTemplates={savedTemplates}
            activeSavedTemplateId={activeSavedTemplateId}
            onSaveTemplate={onSaveTemplate}
            onLoadTemplate={onLoadTemplate}
            onDeleteTemplate={onDeleteTemplate}
          />
        )}

        {activeTool === 'layout' && (
          <LayoutSelector
            cutCount={cutCount}
            onChangeCutCount={onChangeCutCount}
            selectedLayoutId={selectedLayoutId}
            onSelectLayout={onSelectLayout}
            showCutCountPicker
          />
        )}
      </div>
    </aside>
  );
}
