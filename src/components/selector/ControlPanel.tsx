import {
  CheckCircle2,
  Eye,
  FlipHorizontal2,
  Frame,
  Image as ImageIcon,
  LayoutGrid,
  Settings2,
  Sparkles,
  Timer,
  Type,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  BackgroundPreset,
  CountdownSeconds,
  CustomBackgroundItem,
  CustomMemeTemplate,
  CutCount,
  MemeOverlayLayer,
  PasteTargetMode,
} from '../../types/photobooth';
import type { InspectorTool } from '../camera/FloatingToolDock';
import { BackgroundSelector } from './BackgroundSelector';
import { FrameSelector } from './FrameSelector';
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
  selectedFrameId: string;
  onSelectFrame: (id: string) => void;
  isSegmentationEnabled: boolean;
  onToggleSegmentation: () => void;
  onEnableSegmentation: () => void;
  isMirrored: boolean;
  onToggleMirror: () => void;
  countdownSetting: CountdownSeconds;
  onChangeCountdown: (sec: CountdownSeconds) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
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
  frame: {
    title: '프레임 디자인 (16종)',
    subtitle: '클래식 · 패턴 · 영수증 · 신문 프레임',
    icon: Frame,
  },
  cutout: {
    title: '촬영 설정 · 자동 누끼',
    subtitle: 'AI 자동 배경 제거 · 타이머 · 거울 · 사운드',
    icon: Settings2,
  },
};

const COUNTDOWN_OPTIONS: Array<{ value: CountdownSeconds; label: string }> = [
  { value: 0, label: '즉시 촬영' },
  { value: 3, label: '3초' },
  { value: 5, label: '5초' },
];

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
  selectedFrameId,
  onSelectFrame,
  isSegmentationEnabled,
  onToggleSegmentation,
  onEnableSegmentation,
  isMirrored,
  onToggleMirror,
  countdownSetting,
  onChangeCountdown,
  soundEnabled,
  onToggleSound,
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
      {/* 상단 컨텍스트 인스펙터 헤더 */}
      <div className="border-b border-slate-100 px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <HeaderIcon className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">{meta.title}</h2>
              <p className="text-[11px] font-medium text-slate-400">{meta.subtitle}</p>
            </div>
          </div>
        </div>

        {/* 빠른 도구 전환 미니 필 */}
        <div className="mt-3 grid grid-cols-5 gap-1 rounded-xl bg-slate-100 p-1">
          {(
            [
              ['background', '배경·짤'],
              ['meme-editor', '짤편집'],
              ['layout', '컷·배치'],
              ['frame', '프레임'],
              ['cutout', '설정'],
            ] as Array<[InspectorTool, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTool(id)}
              className={`rounded-lg py-1.5 text-[11px] font-extrabold transition ${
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

      {/* 인스펙터 본문 */}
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

        {activeTool === 'frame' && (
          <FrameSelector selectedFrameId={selectedFrameId} onSelectFrame={onSelectFrame} />
        )}

        {activeTool === 'cutout' && (
          <div className="space-y-4">
            {/* 자동 정밀 AI 누끼 상태 카드 */}
            <div className="space-y-3 rounded-2xl border border-violet-200 bg-violet-50/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-violet-950">AI 자동 정밀 누끼</p>
                  <p className="text-[11px] font-medium text-violet-700/85">
                    별도 조절 없이 인물만 자동으로 깔끔하게 분리
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleSegmentation}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold transition ${
                    isSegmentationEnabled
                      ? 'bg-violet-600 text-white'
                      : 'border border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  {isSegmentationEnabled ? (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      ON
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      원본
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-1.5 rounded-xl bg-white/85 p-2.5 text-[11px] font-medium text-slate-600">
                <p className="flex items-center gap-1.5 text-emerald-700 font-bold">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  6-클래스 인물 인식 (머리카락·얼굴·피부·옷·안경)
                </p>
                <p className="flex items-center gap-1.5 text-emerald-700 font-bold">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  뒤쪽 의자·커튼·벽 잡물체 자동 인식 및 제거
                </p>
              </div>
            </div>

            {/* 촬영 보조 설정 (타이머, 거울, 사운드) */}
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                <Timer className="h-3.5 w-3.5 text-violet-600" />
                촬영 타이머 &amp; 편의 설정
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {COUNTDOWN_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangeCountdown(opt.value)}
                    className={`rounded-xl py-2 text-xs font-extrabold transition ${
                      countdownSetting === opt.value
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onToggleMirror}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                    isMirrored
                      ? 'border-violet-300 bg-violet-50 text-violet-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" />
                  거울 모드 {isMirrored ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={onToggleSound}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                    soundEnabled
                      ? 'border-violet-300 bg-violet-50 text-violet-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                  셔터음 {soundEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
