import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Copy,
  Download,
  Eye,
  Frame,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  RotateCcw,
  Sparkles,
  Type,
} from 'lucide-react';
import type {
  BackgroundPreset,
  CapturedCut,
  CustomBackgroundItem,
  CustomMemeTemplate,
  CutCount,
  FramePreset,
  LayoutPreset,
  MemeOverlayLayer,
  PasteTargetMode,
} from '../../types/photobooth';
import {
  copyCanvasToClipboard,
  downloadCanvasAsPng,
  renderCompositeCanvas,
} from '../../utils/canvasExport';
import { BackgroundSelector } from '../selector/BackgroundSelector';
import { FrameSelector } from '../selector/FrameSelector';
import { LayoutSelector } from '../selector/LayoutSelector';
import { MemeTemplateEditor } from '../selector/MemeTemplateEditor';

type EditorTab = 'frame' | 'layout' | 'background' | 'meme-editor';

interface EditorViewProps {
  cutCount: CutCount;
  cuts: Array<CapturedCut | null>;
  layout: LayoutPreset;
  frame: FramePreset;
  background: BackgroundPreset;
  customBgImage: HTMLImageElement | null;
  customBgItems: CustomBackgroundItem[];
  activeCustomBgId: string | null;
  onSelectCustomBg: (itemId: string) => void;
  onPasteClipboardBg: () => void;
  isSegmentationEnabled: boolean;
  onToggleSegmentation: () => void;
  onSelectLayout: (id: string) => void;
  onSelectFrame: (id: string) => void;
  onSelectBackground: (id: string) => void;
  onUploadCustomBg: (file: File) => void;
  footerText: string;
  onChangeFooterText: (text: string) => void;
  showDate: boolean;
  onToggleShowDate: () => void;
  memeFields: Record<string, string>;
  onChangeMemeField: (fullKey: string, value: string) => void;
  onResetMemeField: (fullKey: string) => void;
  selectedZoneKey: string | null;
  onSelectZoneKey: (key: string | null) => void;
  selectedLayerId: string | null;
  onSelectLayerId: (id: string | null) => void;
  onBackToCamera: () => void;
  onRetakeCut: (index: number) => void;
  onNotify: (type: 'success' | 'info' | 'error', message: string) => void;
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

export function EditorView({
  cutCount,
  cuts,
  layout,
  frame,
  background,
  customBgImage,
  customBgItems,
  activeCustomBgId,
  onSelectCustomBg,
  onPasteClipboardBg,
  isSegmentationEnabled,
  onToggleSegmentation,
  onSelectLayout,
  onSelectFrame,
  onSelectBackground,
  onUploadCustomBg,
  footerText,
  onChangeFooterText,
  showDate,
  onToggleShowDate,
  memeFields,
  onChangeMemeField,
  onResetMemeField,
  selectedZoneKey,
  onSelectZoneKey,
  selectedLayerId,
  onSelectLayerId,
  onBackToCamera,
  onRetakeCut,
  onNotify,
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
}: EditorViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeTab, setActiveTab] = useState<EditorTab>('frame');
  const [isRendering, setIsRendering] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isCopying, setIsCopying] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    setIsRendering(true);

    void renderCompositeCanvas(canvas, {
      cuts,
      layout,
      frame,
      background,
      customBgImage,
      isSegmentationEnabled,
      footerText,
      showDate,
      memeFields,
      memeLayers,
    }).finally(() => {
      if (!cancelled) {
        setIsRendering(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    cuts,
    layout,
    frame,
    background,
    customBgImage,
    isSegmentationEnabled,
    footerText,
    showDate,
    memeFields,
    memeLayers,
  ]);

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setIsExporting(true);
    try {
      await downloadCanvasAsPng(
        canvas,
        footerText.trim() ? `누끼네컷_${footerText.trim().slice(0, 12)}` : '누끼네컷'
      );
      onNotify('success', `고해상도 PNG (${layout.canvasWidth}×${layout.canvasHeight}px) 저장 완료!`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : '이미지 저장 중 오류가 발생했습니다.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyClipboard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setIsCopying(true);
    try {
      await copyCanvasToClipboard(canvas);
      onNotify('success', '이미지를 클립보드에 복사했어요! 카톡·디스코드에 바로 Ctrl+V 하세요.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : '클립보드 복사에 실패했습니다.');
    } finally {
      setIsCopying(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 pb-10 lg:grid-cols-[minmax(0,1fr)_390px]">
      {/* 좌측: FigJam 도트 보드 위 고해상도 완성본 미리보기 */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white/90 px-4 py-2.5 shadow-xs backdrop-blur-md">
          <button
            type="button"
            onClick={onBackToCamera}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-extrabold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            촬영 보드로 돌아가기
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <span className="font-mono text-slate-700">
              {layout.canvasWidth} × {layout.canvasHeight}px
            </span>
            {isRendering && <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-600" />}
          </div>
        </div>

        <div className="relative flex min-h-[520px] items-center justify-center overflow-hidden rounded-[24px] border border-slate-200/90 bg-white/60 p-6 shadow-inner backdrop-blur-[2px]">
          <canvas
            ref={canvasRef}
            className="max-h-[72vh] max-w-full rounded-xl shadow-[0_24px_64px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/10"
            style={{ width: 'auto', height: 'auto' }}
          />
        </div>

        {/* 특정 컷 재촬영 퀵 필 */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-xs">
          <span className="text-xs font-bold text-slate-600">마음에 안 드는 컷만 다시 찍기</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {Array.from({ length: cutCount }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onRetakeCut(idx)}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700 transition hover:border-violet-400 hover:bg-violet-50 hover:text-violet-700"
              >
                <RotateCcw className="h-3 w-3" />
                {idx + 1}번 컷
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 우측: FigJam 화이트 인스펙터 & 저장/복사 패널 */}
      <aside className="flex flex-col gap-4">
        {/* 원클릭 저장 & 복사 카드 */}
        <div className="rounded-[24px] border border-slate-200/90 bg-white p-4 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
            <button
              type="button"
              disabled={isExporting}
              onClick={() => void handleDownload()}
              className="flex items-center justify-center gap-2 rounded-full bg-violet-600 px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-violet-600/25 transition hover:bg-violet-500 active:scale-[0.99] disabled:opacity-50"
            >
              {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              <span>이미지로 저장 (고해상도 PNG)</span>
            </button>

            <button
              type="button"
              disabled={isCopying}
              onClick={() => void handleCopyClipboard()}
              className="flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-slate-900 px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-slate-800 active:scale-[0.99] disabled:opacity-50"
            >
              {isCopying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}
              <span>클립보드에 복사 (카톡·디스코드)</span>
            </button>
          </div>
        </div>

        {/* 하단 문구 · 날짜 · 누끼 모드 카드 */}
        <div className="space-y-3 rounded-[24px] border border-slate-200/90 bg-white p-4 shadow-[0_10px_28px_rgba(15,23,42,0.05)]">
          <div className="flex items-center justify-between">
            <label htmlFor="footer-caption-input" className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
              <Type className="h-3.5 w-3.5 text-violet-600" />
              하단 문구 / 짤 제목
            </label>
            <button
              type="button"
              onClick={onToggleShowDate}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                showDate
                  ? 'bg-violet-100 text-violet-800'
                  : 'bg-slate-100 text-slate-500 hover:text-slate-800'
              }`}
            >
              <Calendar className="h-3 w-3" />
              날짜 {showDate ? 'ON' : 'OFF'}
            </button>
          </div>

          <input
            id="footer-caption-input"
            type="text"
            maxLength={32}
            value={footerText}
            onChange={(e) => onChangeFooterText(e.target.value)}
            placeholder="예: 오늘의 레전드 네컷 / 야근 탈출 기념!"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:bg-white focus:outline-none"
          />

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <span className="text-xs font-bold text-slate-600">인물 배경 합성</span>
            <button
              type="button"
              onClick={onToggleSegmentation}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold transition ${
                isSegmentationEnabled
                  ? 'bg-violet-600 text-white'
                  : 'border border-slate-300 bg-white text-slate-700'
              }`}
            >
              {isSegmentationEnabled ? (
                <>
                  <Sparkles className="h-3 w-3" />
                  AI 누끼 ON
                </>
              ) : (
                <>
                  <Eye className="h-3 w-3" />
                  원본 배경
                </>
              )}
            </button>
          </div>
        </div>

        {/* 실시간 스타일 수정 탭 카드 */}
        <div className="flex flex-1 flex-col overflow-hidden rounded-[24px] border border-slate-200/90 bg-white shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
          <div className="grid grid-cols-4 gap-1 border-b border-slate-100 p-2">
            {[
              { id: 'frame' as const, label: '프레임', icon: Frame },
              { id: 'layout' as const, label: '배치', icon: LayoutGrid },
              { id: 'background' as const, label: '배경·짤', icon: ImageIcon },
              { id: 'meme-editor' as const, label: '짤편집', icon: Type },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold transition ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="max-h-[430px] overflow-y-auto p-4">
            {activeTab === 'frame' && (
              <FrameSelector selectedFrameId={frame.id} onSelectFrame={onSelectFrame} />
            )}
            {activeTab === 'layout' && (
              <LayoutSelector
                cutCount={cutCount}
                selectedLayoutId={layout.id}
                onSelectLayout={onSelectLayout}
                showCutCountPicker={false}
              />
            )}
            {activeTab === 'background' && (
              <BackgroundSelector
                selectedBackgroundId={background.id}
                onSelectBackground={onSelectBackground}
                customBgItems={customBgItems}
                activeCustomBgId={activeCustomBgId}
                onSelectCustomBg={onSelectCustomBg}
                onUploadCustomBg={onUploadCustomBg}
                onPasteClipboardBg={onPasteClipboardBg}
                isSegmentationEnabled={isSegmentationEnabled}
                onEnableSegmentation={() => {
                  if (!isSegmentationEnabled) onToggleSegmentation();
                }}
                onOpenMemeEditor={() => setActiveTab('meme-editor')}
              />
            )}
            {activeTab === 'meme-editor' && (
              <MemeTemplateEditor
                backgroundPreset={background}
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
          </div>
        </div>
      </aside>
    </div>
  );
}
