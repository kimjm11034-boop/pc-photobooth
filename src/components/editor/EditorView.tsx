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
  CutCount,
  FramePreset,
  LayoutPreset,
} from '../../types/photobooth';
import {
  copyCanvasToClipboard,
  downloadCanvasAsPng,
  renderCompositeCanvas,
} from '../../utils/canvasExport';
import { BackgroundSelector } from '../selector/BackgroundSelector';
import { FrameSelector } from '../selector/FrameSelector';
import { LayoutSelector } from '../selector/LayoutSelector';

type EditorTab = 'frame' | 'layout' | 'background';

interface EditorViewProps {
  cutCount: CutCount;
  cuts: Array<CapturedCut | null>;
  layout: LayoutPreset;
  frame: FramePreset;
  background: BackgroundPreset;
  customBgImage: HTMLImageElement | null;
  customBgUrl: string | null;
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
  memeText: string;
  onChangeMemeText: (text: string) => void;
  onBackToCamera: () => void;
  onRetakeCut: (index: number) => void;
  onNotify: (type: 'success' | 'info' | 'error', message: string) => void;
}

export function EditorView({
  cutCount,
  cuts,
  layout,
  frame,
  background,
  customBgImage,
  customBgUrl,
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
  memeText,
  onChangeMemeText,
  onBackToCamera,
  onRetakeCut,
  onNotify,
}: EditorViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeTab, setActiveTab] = useState<EditorTab>('frame');
  const [isRendering, setIsRendering] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isCopying, setIsCopying] = useState(false);

  // 레이아웃, 프레임, 배경, 하단 문구 변경 시 실시간 고해상도 캔버스 재합성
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
      memeText,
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
    memeText,
  ]);

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setIsExporting(true);
    try {
      await downloadCanvasAsPng(canvas, footerText.trim() ? `누끼네컷_${footerText.trim().slice(0, 12)}` : '누끼네컷');
      onNotify('success', `고해상도 PNG (${layout.canvasWidth}×${layout.canvasHeight}px) 저장이 완료되었습니다.`);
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
      onNotify('success', '이미지가 클립보드에 복사되었습니다! 카카오톡·디스코드에 바로 붙여넣으세요.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : '클립보드 복사에 실패했습니다.');
    } finally {
      setIsCopying(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_390px]">
      {/* 좌측: 최종 합성 결과물 고해상도 실시간 미리보기 */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800/90 bg-zinc-900/75 px-4 py-3">
          <button
            type="button"
            onClick={onBackToCamera}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950/70 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            촬영 화면으로 돌아가기
          </button>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="font-mono text-zinc-300">
              출력 해상도 {layout.canvasWidth} × {layout.canvasHeight}px
            </span>
            {isRendering && <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-400" />}
          </div>
        </div>

        {/* 캔버스 스테이지 */}
        <div className="relative flex min-h-[520px] items-center justify-center overflow-hidden rounded-2xl border border-zinc-800 bg-[radial-gradient(circle_at_center,#27272a_1px,transparent_1px)] bg-[length:20px_20px] bg-zinc-950 p-6">
          <canvas
            ref={canvasRef}
            className="max-h-[72vh] max-w-full rounded-lg shadow-[0_24px_80px_rgba(0,0,0,0.65)] ring-1 ring-white/10"
            style={{ width: 'auto', height: 'auto' }}
          />
        </div>

        {/* 컷별 빠른 재촬영 바 */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800/90 bg-zinc-900/70 px-4 py-3">
          <span className="text-xs font-semibold text-zinc-300">특정 컷만 다시 찍고 싶다면?</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {Array.from({ length: cutCount }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onRetakeCut(idx)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700/80 bg-zinc-950/70 px-2.5 py-1 text-xs font-semibold text-zinc-300 transition hover:border-violet-400 hover:text-violet-200"
              >
                <RotateCcw className="h-3 w-3" />
                {idx + 1}번 컷
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 우측: 실시간 편집 컨트롤 & 저장/복사 패널 */}
      <aside className="flex flex-col gap-4">
        {/* 저장 & 클립보드 복사 CTA 카드 */}
        <div className="rounded-2xl border border-violet-500/30 bg-gradient-to-b from-violet-950/40 to-zinc-900/90 p-4 shadow-xl">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
            <button
              type="button"
              disabled={isExporting}
              onClick={() => void handleDownload()}
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-fuchsia-600/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
            >
              {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              <span>이미지로 저장 (고해상도 PNG)</span>
            </button>

            <button
              type="button"
              disabled={isCopying}
              onClick={() => void handleCopyClipboard()}
              className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm font-bold text-zinc-100 transition hover:border-violet-400/60 hover:bg-zinc-800 active:scale-[0.99] disabled:opacity-50"
            >
              {isCopying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}
              <span>클립보드에 복사 (카톡·디스코드)</span>
            </button>
          </div>
        </div>

        {/* 하단 문구 & 날짜 + 누끼/원본 전환 카드 */}
        <div className="space-y-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/75 p-4">
          <div className="flex items-center justify-between">
            <label htmlFor="footer-caption-input" className="flex items-center gap-1.5 text-xs font-bold text-zinc-200">
              <Type className="h-3.5 w-3.5 text-violet-400" />
              하단 문구 / 짤 제목
            </label>
            <button
              type="button"
              onClick={onToggleShowDate}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                showDate
                  ? 'bg-violet-500/20 text-violet-200 ring-1 ring-violet-400/40'
                  : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Calendar className="h-3 w-3" />
              날짜 자동 기입 {showDate ? 'ON' : 'OFF'}
            </button>
          </div>

          <input
            id="footer-caption-input"
            type="text"
            maxLength={32}
            value={footerText}
            onChange={(e) => onChangeFooterText(e.target.value)}
            placeholder="예: 오늘의 레전드 네컷 / 야근 탈출 기념!"
            className="w-full rounded-xl border border-zinc-700/80 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-violet-400 focus:outline-none"
          />

          <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/60 px-3 py-2">
            <span className="text-xs font-medium text-zinc-300">인물 배경 합성 모드</span>
            <button
              type="button"
              onClick={onToggleSegmentation}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                isSegmentationEnabled
                  ? 'bg-violet-600 text-white'
                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {isSegmentationEnabled ? (
                <>
                  <Sparkles className="h-3 w-3" />
                  AI 누끼 적용
                </>
              ) : (
                <>
                  <Eye className="h-3 w-3" />
                  원본 배경 표시
                </>
              )}
            </button>
          </div>
        </div>

        {/* 프레임 / 레이아웃 / 인물 배경 실시간 전환 탭 */}
        <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/75">
          <div className="grid grid-cols-3 gap-1 border-b border-zinc-800 p-2">
            {[
              { id: 'frame' as const, label: '프레임', icon: Frame },
              { id: 'layout' as const, label: '레이아웃', icon: LayoutGrid },
              { id: 'background' as const, label: '인물 배경', icon: ImageIcon },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-violet-600 text-white'
                      : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="max-h-[420px] overflow-y-auto p-4">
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
                customBgUrl={customBgUrl}
                onUploadCustomBg={onUploadCustomBg}
                memeText={memeText}
                onChangeMemeText={onChangeMemeText}
                isSegmentationEnabled={isSegmentationEnabled}
                onEnableSegmentation={() => {
                  if (!isSegmentationEnabled) onToggleSegmentation();
                }}
              />
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
