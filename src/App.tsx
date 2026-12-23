import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import { CameraStage } from './components/camera/CameraStage';
import { FilmStripBar } from './components/camera/FilmStripBar';
import { FloatingToolDock, type InspectorTool } from './components/camera/FloatingToolDock';
import { ToastContainer } from './components/common/ToastContainer';
import { EditorView } from './components/editor/EditorView';
import { ControlPanel } from './components/selector/ControlPanel';
import { useSegmentation } from './hooks/useSegmentation';
import { useSpacebar } from './hooks/useSpacebar';
import { useWebcam } from './hooks/useWebcam';
import { getBackgroundPreset } from './presets/backgrounds';
import { getFramePreset } from './presets/frames';
import { getLayoutPreset, getLayoutsByCutCount } from './presets/layouts';
import type {
  AppMode,
  CapturedCut,
  CountdownSeconds,
  CustomBackgroundItem,
  CustomMemeTemplate,
  CutCount,
  MemeImageLayer,
  MemeOverlayLayer,
  MemeTextLayer,
  PasteTargetMode,
  SegmentationQuality,
  ToastMessage,
} from './types/photobooth';
import { playCountdownBeep, playShutterSound } from './utils/sound';

const INITIAL_CUT_COUNT: CutCount = 4;

export function App() {
  const [appMode, setAppMode] = useState<AppMode>('capture');
  const [activeTool, setActiveTool] = useState<InspectorTool>('background');

  // 카메라 & 정밀 누끼 설정
  const [isMirrored, setIsMirrored] = useState(true);
  const [isSegmentationEnabled, setIsSegmentationEnabled] = useState(true);
  const [segmentationQuality, setSegmentationQuality] = useState<SegmentationQuality>('accurate');
  const [cutThreshold, setCutThreshold] = useState(0.5);
  const [edgeFeatherPx, setEdgeFeatherPx] = useState(1.5);
  const [countdownSetting, setCountdownSetting] = useState<CountdownSeconds>(3);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // 배경 · 짤 템플릿 편집 상태
  const [selectedBackgroundId, setSelectedBackgroundId] = useState('solid-white');
  const [customBgItems, setCustomBgItems] = useState<CustomBackgroundItem[]>([]);
  const [activeCustomBgId, setActiveCustomBgId] = useState<string | null>(null);
  const [memeFields, setMemeFields] = useState<Record<string, string>>({});
  const [memeLayers, setMemeLayers] = useState<MemeOverlayLayer[]>([]);
  const [pasteTargetMode, setPasteTargetMode] = useState<PasteTargetMode>('background');
  const [savedTemplates, setSavedTemplates] = useState<CustomMemeTemplate[]>([]);
  const [activeSavedTemplateId, setActiveSavedTemplateId] = useState<string | null>(null);
  const [isZoneEditVisible, setIsZoneEditVisible] = useState(true);
  const [selectedZoneKey, setSelectedZoneKey] = useState<string | null>(null);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);

  // 컷 수 · 레이아웃 · 프레임
  const [cutCount, setCutCount] = useState<CutCount>(INITIAL_CUT_COUNT);
  const [selectedLayoutId, setSelectedLayoutId] = useState('4-strip');
  const [selectedFrameId, setSelectedFrameId] = useState('classic-black');

  // 편집기 텍스트 & 날짜
  const [footerText, setFooterText] = useState('');
  const [showDate, setShowDate] = useState(true);

  // 촬영된 컷 배열 & 재촬영 상태
  const [cuts, setCuts] = useState<Array<CapturedCut | null>>(() =>
    Array.from({ length: INITIAL_CUT_COUNT }, () => null)
  );
  const [retakeIndex, setRetakeIndex] = useState<number | null>(null);
  const [returnToEditorAfterRetake, setReturnToEditorAfterRetake] = useState(false);

  // 카운트다운 & 셔터 플래시 & 토스트
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const autoAdvanceTimerRef = useRef<number | null>(null);

  const activeCustomBg = useMemo(
    () => customBgItems.find((item) => item.id === activeCustomBgId) ?? customBgItems[0] ?? null,
    [customBgItems, activeCustomBgId]
  );

  const backgroundPreset = useMemo(
    () => getBackgroundPreset(selectedBackgroundId),
    [selectedBackgroundId]
  );
  const layoutPreset = useMemo(() => getLayoutPreset(selectedLayoutId), [selectedLayoutId]);
  const framePreset = useMemo(() => getFramePreset(selectedFrameId), [selectedFrameId]);

  const notify = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const webcam = useWebcam(appMode === 'capture');

  const { segmentationStatus, segmentationError, captureCurrentFrame } = useSegmentation({
    videoRef: webcam.videoRef,
    canvasRef: previewCanvasRef,
    isCameraReady: webcam.status === 'ready',
    isActive: appMode === 'capture',
    isMirrored,
    isSegmentationEnabled,
    segmentationQuality,
    cutThreshold,
    edgeFeatherPx,
    backgroundPreset,
    customBgImage: activeCustomBg?.image ?? null,
    memeFields,
    memeLayers,
  });

  const activeSlotIndex = useMemo(() => {
    if (retakeIndex !== null && retakeIndex < cutCount) {
      return retakeIndex;
    }
    const firstEmpty = cuts.findIndex((c) => c === null);
    return firstEmpty === -1 ? null : firstEmpty;
  }, [cuts, cutCount, retakeIndex]);

  const filledCount = useMemo(() => cuts.filter(Boolean).length, [cuts]);

  const clearCountdownTimer = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdownValue(null);
  }, []);

  useEffect(() => {
    return () => {
      clearCountdownTimer();
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (autoAdvanceTimerRef.current !== null) window.clearTimeout(autoAdvanceTimerRef.current);
    };
  }, [clearCountdownTimer]);

  const registerCustomBackgroundBlob = useCallback(
    (blob: Blob, label: string) => {
      if (!blob.type.startsWith('image/')) {
        notify('error', '이미지 파일(PNG, JPG, WebP 등)만 등록할 수 있습니다.');
        return;
      }

      const objectUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const newItem: CustomBackgroundItem = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: label,
          url: objectUrl,
          image: img,
        };
        setCustomBgItems((prev) => [newItem, ...prev].slice(0, 6));
        setActiveCustomBgId(newItem.id);
        setSelectedBackgroundId('custom-upload');
        setIsSegmentationEnabled(true);
        notify('success', `'${label}' 이미지를 배경으로 적용했습니다!`);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        notify('error', '이미지를 불러올 수 없습니다.');
      };
      img.src = objectUrl;
    },
    [notify]
  );

  const addStickerImageBlob = useCallback(
    (blob: Blob, label: string) => {
      if (!blob.type.startsWith('image/')) {
        notify('error', '이미지 파일만 짤 스티커로 추가할 수 있습니다.');
        return;
      }

      const objectUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const newLayer: MemeImageLayer = {
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'image',
          name: label,
          url: objectUrl,
          image: img,
          x: 0.78,
          y: 0.28,
          scale: 0.28,
          rotation: 0,
          placement: 'front',
        };
        setMemeLayers((prev) => [...prev, newLayer]);
        setSelectedZoneKey(null);
        setSelectedLayerId(newLayer.id);
        setIsZoneEditVisible(true);
        notify('success', `'${label}' 스티커를 짤에 추가했습니다!`);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        notify('error', '스티커 이미지를 불러올 수 없습니다.');
      };
      img.src = objectUrl;
    },
    [notify]
  );

  const handleUploadCustomBg = useCallback(
    (file: File) => {
      registerCustomBackgroundBlob(file, file.name || '업로드 배경');
    },
    [registerCustomBackgroundBlob]
  );

  const handleUploadStickerFile = useCallback(
    (file: File) => {
      addStickerImageBlob(file, file.name || '스티커 이미지');
    },
    [addStickerImageBlob]
  );

  const readClipboardImage = useCallback(
    async (target: PasteTargetMode) => {
      if (!navigator.clipboard?.read) {
        notify('info', '이 브라우저에서는 Ctrl+V 단축키로 이미지를 바로 붙여넣어 주세요.');
        return;
      }
      try {
        const items = await navigator.clipboard.read();
        for (const clipItem of items) {
          const imageType = clipItem.types.find((t) => t.startsWith('image/'));
          if (imageType) {
            const blob = await clipItem.getType(imageType);
            if (target === 'sticker') {
              addStickerImageBlob(blob, '복붙 스티커');
            } else {
              registerCustomBackgroundBlob(blob, '클립보드 배경');
            }
            return;
          }
        }
        notify('info', '클립보드에 복사된 이미지가 없습니다. 이미지를 복사한 뒤 다시 눌러보세요.');
      } catch {
        notify('info', '클립보드 권한이 거부되었거나 지원되지 않습니다. Ctrl+V를 직접 눌러 붙여넣어 주세요.');
      }
    },
    [addStickerImageBlob, notify, registerCustomBackgroundBlob]
  );

  useEffect(() => {
    const handleGlobalPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;

      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            event.preventDefault();
            if (pasteTargetMode === 'sticker') {
              addStickerImageBlob(blob, '복붙 스티커');
            } else {
              registerCustomBackgroundBlob(blob, '붙여넣은 배경');
            }
            return;
          }
        }
      }
    };

    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, [addStickerImageBlob, pasteTargetMode, registerCustomBackgroundBlob]);

  const handleSelectBackground = useCallback((id: string) => {
    setSelectedBackgroundId(id);
    setSelectedZoneKey(null);
  }, []);

  const handleSelectTool = useCallback((tool: InspectorTool) => {
    setActiveTool(tool);
    if (tool === 'meme-editor') {
      setIsZoneEditVisible(true);
    }
  }, []);

  const handleChangeMemeField = useCallback((fullKey: string, value: string) => {
    setMemeFields((prev) => ({ ...prev, [fullKey]: value }));
  }, []);

  const handleResetMemeField = useCallback((fullKey: string) => {
    setMemeFields((prev) => {
      const next = { ...prev };
      delete next[fullKey];
      return next;
    });
  }, []);

  const handleAddTextLayer = useCallback(() => {
    const newText: MemeTextLayer = {
      id: `txt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'text',
      text: '여기에 짤 문구 입력!',
      x: 0.5,
      y: 0.84,
      fontSize: 8,
      color: '#fef08a',
      style: 'outline',
      placement: 'front',
    };
    setMemeLayers((prev) => [...prev, newText]);
    setSelectedZoneKey(null);
    setSelectedLayerId(newText.id);
    setIsZoneEditVisible(true);
  }, []);

  const handleUpdateLayer = useCallback((id: string, patch: Partial<MemeOverlayLayer>) => {
    setMemeLayers((prev) =>
      prev.map((layer) => (layer.id === id ? ({ ...layer, ...patch } as MemeOverlayLayer) : layer))
    );
  }, []);

  const handleDeleteLayer = useCallback((id: string) => {
    setMemeLayers((prev) => prev.filter((layer) => layer.id !== id));
    setSelectedLayerId((prev) => (prev === id ? null : prev));
  }, []);

  const handleClearLayers = useCallback(() => {
    setMemeLayers([]);
    setSelectedLayerId(null);
    notify('info', '추가한 짤 문구·스티커를 모두 비웠습니다.');
  }, [notify]);

  const handleSaveTemplate = useCallback(
    (name: string, overwriteId?: string | null) => {
      const snapshotLayers = memeLayers.map((l) => ({ ...l }));
      const snapshotFields = { ...memeFields };
      if (overwriteId) {
        setSavedTemplates((prev) =>
          prev.map((tpl) =>
            tpl.id === overwriteId
              ? {
                  ...tpl,
                  name: name || tpl.name,
                  baseBackgroundId: selectedBackgroundId,
                  customBgId: activeCustomBg?.id ?? null,
                  memeFields: snapshotFields,
                  layers: snapshotLayers,
                }
              : tpl
          )
        );
        notify('success', '내 짤 템플릿 수정 사항을 저장했습니다!');
        return;
      }

      const newTpl: CustomMemeTemplate = {
        id: `tpl-${Date.now()}`,
        name,
        baseBackgroundId: selectedBackgroundId,
        customBgId: activeCustomBg?.id ?? null,
        memeFields: snapshotFields,
        layers: snapshotLayers,
      };
      setSavedTemplates((prev) => [newTpl, ...prev]);
      setActiveSavedTemplateId(newTpl.id);
      notify('success', `'${name}' 템플릿을 내 짤 목록에 추가했습니다!`);
    },
    [activeCustomBg?.id, memeFields, memeLayers, notify, selectedBackgroundId]
  );

  const handleLoadTemplate = useCallback(
    (templateId: string) => {
      const tpl = savedTemplates.find((t) => t.id === templateId);
      if (!tpl) return;
      setSelectedBackgroundId(tpl.baseBackgroundId);
      if (tpl.customBgId) setActiveCustomBgId(tpl.customBgId);
      setMemeFields({ ...tpl.memeFields });
      setMemeLayers(tpl.layers.map((l) => ({ ...l })));
      setActiveSavedTemplateId(tpl.id);
      setSelectedZoneKey(null);
      setSelectedLayerId(null);
      setIsSegmentationEnabled(true);
      notify('info', `'${tpl.name}' 템플릿을 불러왔습니다.`);
    },
    [notify, savedTemplates]
  );

  const handleDeleteTemplate = useCallback((templateId: string) => {
    setSavedTemplates((prev) => prev.filter((t) => t.id !== templateId));
    setActiveSavedTemplateId((prev) => (prev === templateId ? null : prev));
  }, []);

  const handleChangeCutCount = useCallback((nextCount: CutCount) => {
    setCutCount(nextCount);
    const matchingLayouts = getLayoutsByCutCount(nextCount);
    if (matchingLayouts.length > 0) {
      setSelectedLayoutId(matchingLayouts[0].id);
    }
    setCuts((prev) => Array.from({ length: nextCount }, (_, idx) => prev[idx] ?? null));
    setRetakeIndex((prev) => (prev !== null && prev < nextCount ? prev : null));
  }, []);

  const handleCycleCountdown = useCallback(() => {
    setCountdownSetting((prev) => (prev === 0 ? 3 : prev === 3 ? 5 : 0));
  }, []);

  const executeCapture = useCallback(
    (targetIndex: number) => {
      const frame = captureCurrentFrame();
      if (!frame) {
        notify('error', '카메라 프레임이 아직 준비되지 않았습니다. 잠시 후 다시 시도해 주세요.');
        return;
      }

      setIsFlashing(true);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => setIsFlashing(false), 380);

      if (soundEnabled) {
        playShutterSound();
      }

      const newCut: CapturedCut = {
        id: `${Date.now()}-${targetIndex}`,
        rawDataUrl: frame.rawDataUrl,
        cutoutDataUrl: frame.cutoutDataUrl,
        capturedAt: Date.now(),
      };

      const wasRetakingForEditor = returnToEditorAfterRetake;
      setRetakeIndex(null);
      setReturnToEditorAfterRetake(false);

      setCuts((prev) => {
        const next = [...prev];
        next[targetIndex] = newCut;

        const isAllFilled = next.length === cutCount && next.every(Boolean);
        if (isAllFilled) {
          if (autoAdvanceTimerRef.current !== null) {
            window.clearTimeout(autoAdvanceTimerRef.current);
          }
          autoAdvanceTimerRef.current = window.setTimeout(() => {
            setAppMode('editor');
            notify(
              'success',
              wasRetakingForEditor
                ? `${targetIndex + 1}번 컷 재촬영이 반영되었습니다!`
                : `${cutCount}장 촬영 완료! 프레임과 문구를 꾸며보세요.`
            );
          }, 520);
        }
        return next;
      });
    },
    [captureCurrentFrame, cutCount, notify, returnToEditorAfterRetake, soundEnabled]
  );

  const triggerShoot = useCallback(() => {
    if (appMode !== 'capture') return;
    if (webcam.status !== 'ready') return;
    if (countdownValue !== null) return;

    if (activeSlotIndex === null) {
      notify('info', '모든 컷이 채워졌습니다. 다시 찍을 컷을 선택하거나 편집·저장으로 이동해 주세요.');
      return;
    }

    const targetIdx = activeSlotIndex;

    if (countdownSetting === 0) {
      executeCapture(targetIdx);
      return;
    }

    let remaining = countdownSetting;
    setCountdownValue(remaining);
    if (soundEnabled) {
      playCountdownBeep(remaining);
    }

    countdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        setCountdownValue(remaining);
        if (soundEnabled) {
          playCountdownBeep(remaining);
        }
      } else {
        clearCountdownTimer();
        executeCapture(targetIdx);
      }
    }, 1000);
  }, [
    activeSlotIndex,
    appMode,
    clearCountdownTimer,
    countdownSetting,
    countdownValue,
    executeCapture,
    notify,
    soundEnabled,
    webcam.status,
  ]);

  useSpacebar(triggerShoot, appMode === 'capture' && webcam.status === 'ready');

  const handleSelectRetake = useCallback(
    (index: number) => {
      clearCountdownTimer();
      setRetakeIndex(index);
      setReturnToEditorAfterRetake(false);
    },
    [clearCountdownTimer]
  );

  const handleRetakeFromEditor = useCallback(
    (index: number) => {
      clearCountdownTimer();
      setRetakeIndex(index);
      setReturnToEditorAfterRetake(true);
      setAppMode('capture');
      notify('info', `${index + 1}번 컷을 다시 촬영합니다. Space 또는 찰칵 버튼을 눌러주세요.`);
    },
    [clearCountdownTimer, notify]
  );

  const handleResetAllCuts = useCallback(() => {
    clearCountdownTimer();
    setCuts(Array.from({ length: cutCount }, () => null));
    setRetakeIndex(null);
    setReturnToEditorAfterRetake(false);
    notify('info', '모든 촬영 컷을 초기화했습니다.');
  }, [clearCountdownTimer, cutCount, notify]);

  return (
    <div className="bg-figjam-dots min-h-screen text-slate-900">
      {/* 미니멀 라이트 상단 헤더 */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm shadow-violet-600/30">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="flex items-baseline gap-2">
              <h1 className="text-base font-black tracking-tight text-slate-900">누끼네컷</h1>
              <span className="hidden text-xs font-semibold text-slate-400 sm:inline">
                AI 포토부스 &amp; 짤 메이커
              </span>
            </div>
          </div>

          {/* 중앙 2스텝 세그먼트 */}
          <div className="flex items-center rounded-full border border-slate-200 bg-slate-100/90 p-1">
            <button
              type="button"
              onClick={() => setAppMode('capture')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold transition ${
                appMode === 'capture'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              1. 촬영 ({filledCount}/{cutCount})
            </button>
            <button
              type="button"
              disabled={filledCount === 0}
              onClick={() => {
                clearCountdownTimer();
                setAppMode('editor');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                appMode === 'editor'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              2. 편집 · 저장
            </button>
          </div>

          <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 md:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5" />
            서버 전송 없음 · 100% 브라우저 로컬 처리
          </span>
        </div>
      </header>

      {/* FigJam 도트 작업대 메인 영역 */}
      <main className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6">
        {appMode === 'capture' ? (
          <>
            <div className="grid grid-cols-1 gap-5 pb-28 lg:grid-cols-[minmax(0,1fr)_370px]">
              {/* 좌측: 통합 화이트 카드 (카메라 뷰포트 + Apple Photo Booth 필름 릴) */}
              <section className="rounded-[24px] border border-slate-200/90 bg-white p-3.5 shadow-[0_14px_40px_rgba(15,23,42,0.07)]">
                <CameraStage
                  videoRef={webcam.videoRef}
                  canvasRef={previewCanvasRef}
                  webcamStatus={webcam.status}
                  webcamError={webcam.errorMessage}
                  devices={webcam.devices}
                  selectedDeviceId={webcam.selectedDeviceId}
                  onSelectDevice={webcam.selectDevice}
                  onRetryWebcam={webcam.retry}
                  segmentationStatus={segmentationStatus}
                  segmentationError={segmentationError}
                  isMirrored={isMirrored}
                  onToggleMirror={() => setIsMirrored((prev) => !prev)}
                  isSegmentationEnabled={isSegmentationEnabled}
                  onToggleSegmentation={() => setIsSegmentationEnabled((prev) => !prev)}
                  segmentationQuality={segmentationQuality}
                  soundEnabled={soundEnabled}
                  onToggleSound={() => setSoundEnabled((prev) => !prev)}
                  countdownValue={countdownValue}
                  isFlashing={isFlashing}
                  activeSlotIndex={activeSlotIndex}
                  isRetaking={retakeIndex !== null}
                  onCancelCountdown={clearCountdownTimer}
                  backgroundPreset={backgroundPreset}
                  isZoneEditVisible={isZoneEditVisible}
                  onToggleZoneEditVisible={() => setIsZoneEditVisible((prev) => !prev)}
                  memeFields={memeFields}
                  onChangeMemeField={handleChangeMemeField}
                  onResetMemeField={handleResetMemeField}
                  memeLayers={memeLayers}
                  selectedZoneKey={selectedZoneKey}
                  onSelectZoneKey={(key) => {
                    setSelectedZoneKey(key);
                    if (key) setActiveTool('meme-editor');
                  }}
                  selectedLayerId={selectedLayerId}
                  onSelectLayerId={(id) => {
                    setSelectedLayerId(id);
                    if (id) setActiveTool('meme-editor');
                  }}
                  onUpdateLayer={handleUpdateLayer}
                  onDeleteLayer={handleDeleteLayer}
                />

                <FilmStripBar
                  cutCount={cutCount}
                  cuts={cuts}
                  activeSlotIndex={activeSlotIndex}
                  isSegmentationEnabled={isSegmentationEnabled}
                  backgroundPreset={backgroundPreset}
                  customBgUrl={activeCustomBg?.url ?? null}
                  onSelectRetake={handleSelectRetake}
                  onResetAll={handleResetAllCuts}
                  onProceedToEditor={() => {
                    clearCountdownTimer();
                    setAppMode('editor');
                  }}
                />
              </section>

              {/* 우측: 하단 플로팅 독과 연동되는 컨텍스트 인스펙터 카드 */}
              <div className="lg:sticky lg:top-[72px] lg:h-[calc(100vh-160px)]">
                <ControlPanel
                  activeTool={activeTool}
                  onSelectTool={handleSelectTool}
                  cutCount={cutCount}
                  onChangeCutCount={handleChangeCutCount}
                  selectedLayoutId={selectedLayoutId}
                  onSelectLayout={setSelectedLayoutId}
                  backgroundPreset={backgroundPreset}
                  selectedBackgroundId={selectedBackgroundId}
                  onSelectBackground={handleSelectBackground}
                  customBgItems={customBgItems}
                  activeCustomBgId={activeCustomBg?.id ?? null}
                  onSelectCustomBg={setActiveCustomBgId}
                  onUploadCustomBg={handleUploadCustomBg}
                  onPasteClipboardBg={() => void readClipboardImage('background')}
                  memeFields={memeFields}
                  onChangeMemeField={handleChangeMemeField}
                  onResetMemeField={handleResetMemeField}
                  selectedZoneKey={selectedZoneKey}
                  onSelectZoneKey={setSelectedZoneKey}
                  selectedLayerId={selectedLayerId}
                  onSelectLayerId={setSelectedLayerId}
                  selectedFrameId={selectedFrameId}
                  onSelectFrame={setSelectedFrameId}
                  isSegmentationEnabled={isSegmentationEnabled}
                  onToggleSegmentation={() => setIsSegmentationEnabled((prev) => !prev)}
                  onEnableSegmentation={() => setIsSegmentationEnabled(true)}
                  segmentationQuality={segmentationQuality}
                  onChangeSegmentationQuality={setSegmentationQuality}
                  cutThreshold={cutThreshold}
                  onChangeCutThreshold={setCutThreshold}
                  edgeFeatherPx={edgeFeatherPx}
                  onChangeEdgeFeather={setEdgeFeatherPx}
                  isMirrored={isMirrored}
                  onToggleMirror={() => setIsMirrored((prev) => !prev)}
                  countdownSetting={countdownSetting}
                  onChangeCountdown={setCountdownSetting}
                  soundEnabled={soundEnabled}
                  onToggleSound={() => setSoundEnabled((prev) => !prev)}
                  memeLayers={memeLayers}
                  onAddTextLayer={handleAddTextLayer}
                  onUpdateLayer={handleUpdateLayer}
                  onDeleteLayer={handleDeleteLayer}
                  onClearLayers={handleClearLayers}
                  onUploadStickerFile={handleUploadStickerFile}
                  onPasteStickerClipboard={() => void readClipboardImage('sticker')}
                  pasteTargetMode={pasteTargetMode}
                  onChangePasteTargetMode={setPasteTargetMode}
                  savedTemplates={savedTemplates}
                  activeSavedTemplateId={activeSavedTemplateId}
                  onSaveTemplate={handleSaveTemplate}
                  onLoadTemplate={handleLoadTemplate}
                  onDeleteTemplate={handleDeleteTemplate}
                />
              </div>
            </div>

            {/* FigJam 하단 중앙 플로팅 툴 독 */}
            <FloatingToolDock
              activeTool={activeTool}
              onSelectTool={handleSelectTool}
              layerCount={memeLayers.length}
              countdownSetting={countdownSetting}
              onCycleCountdown={handleCycleCountdown}
              countdownValue={countdownValue}
              activeSlotIndex={activeSlotIndex}
              isRetaking={retakeIndex !== null}
              canShoot={webcam.status === 'ready' && activeSlotIndex !== null}
              onShoot={triggerShoot}
              filledCount={filledCount}
              cutCount={cutCount}
              onOpenEditor={() => {
                clearCountdownTimer();
                setAppMode('editor');
              }}
            />
          </>
        ) : (
          <EditorView
            cutCount={cutCount}
            cuts={cuts}
            layout={layoutPreset}
            frame={framePreset}
            background={backgroundPreset}
            customBgImage={activeCustomBg?.image ?? null}
            customBgItems={customBgItems}
            activeCustomBgId={activeCustomBg?.id ?? null}
            onSelectCustomBg={setActiveCustomBgId}
            onPasteClipboardBg={() => void readClipboardImage('background')}
            isSegmentationEnabled={isSegmentationEnabled}
            onToggleSegmentation={() => setIsSegmentationEnabled((prev) => !prev)}
            onSelectLayout={setSelectedLayoutId}
            onSelectFrame={setSelectedFrameId}
            onSelectBackground={handleSelectBackground}
            onUploadCustomBg={handleUploadCustomBg}
            footerText={footerText}
            onChangeFooterText={setFooterText}
            showDate={showDate}
            onToggleShowDate={() => setShowDate((prev) => !prev)}
            memeFields={memeFields}
            onChangeMemeField={handleChangeMemeField}
            onResetMemeField={handleResetMemeField}
            selectedZoneKey={selectedZoneKey}
            onSelectZoneKey={setSelectedZoneKey}
            selectedLayerId={selectedLayerId}
            onSelectLayerId={setSelectedLayerId}
            onBackToCamera={() => setAppMode('capture')}
            onRetakeCut={handleRetakeFromEditor}
            onNotify={notify}
            memeLayers={memeLayers}
            onAddTextLayer={handleAddTextLayer}
            onUpdateLayer={handleUpdateLayer}
            onDeleteLayer={handleDeleteLayer}
            onClearLayers={handleClearLayers}
            onUploadStickerFile={handleUploadStickerFile}
            onPasteStickerClipboard={() => void readClipboardImage('sticker')}
            pasteTargetMode={pasteTargetMode}
            onChangePasteTargetMode={setPasteTargetMode}
            savedTemplates={savedTemplates}
            activeSavedTemplateId={activeSavedTemplateId}
            onSaveTemplate={handleSaveTemplate}
            onLoadTemplate={handleLoadTemplate}
            onDeleteTemplate={handleDeleteTemplate}
          />
        )}
      </main>

      <ToastContainer toasts={toasts} />
    </div>
  );
}

export default App;
