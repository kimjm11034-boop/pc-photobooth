import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import { CameraStage } from './components/camera/CameraStage';
import { FilmStripBar } from './components/camera/FilmStripBar';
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
  CutCount,
  ToastMessage,
} from './types/photobooth';
import { playCountdownBeep, playShutterSound } from './utils/sound';

const INITIAL_CUT_COUNT: CutCount = 4;

export function App() {
  const [appMode, setAppMode] = useState<AppMode>('capture');

  // 카메라 & 누끼 설정
  const [isMirrored, setIsMirrored] = useState(true);
  const [isSegmentationEnabled, setIsSegmentationEnabled] = useState(true);
  const [edgeFeatherPx, setEdgeFeatherPx] = useState(3);
  const [countdownSetting, setCountdownSetting] = useState<CountdownSeconds>(3);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // 배경 · 컷 수 · 레이아웃 · 프레임 설정
  const [selectedBackgroundId, setSelectedBackgroundId] = useState('grad-cyberpunk');
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const [customBgImage, setCustomBgImage] = useState<HTMLImageElement | null>(null);
  const [memeText, setMemeText] = useState('');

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

  // 웹캠 스트림 (촬영 모드에서만 활성화해 리소스 절약)
  const webcam = useWebcam(appMode === 'capture');

  // 실시간 MediaPipe 누끼 세그멘테이션
  const { segmentationStatus, segmentationError, captureCurrentFrame } = useSegmentation({
    videoRef: webcam.videoRef,
    canvasRef: previewCanvasRef,
    isCameraReady: webcam.status === 'ready',
    isActive: appMode === 'capture',
    isMirrored,
    isSegmentationEnabled,
    edgeFeatherPx,
    backgroundPreset,
    customBgImage,
    memeText,
  });

  // 현재 촬영 대상 슬롯 계산
  const activeSlotIndex = useMemo(() => {
    if (retakeIndex !== null && retakeIndex < cutCount) {
      return retakeIndex;
    }
    const firstEmpty = cuts.findIndex((c) => c === null);
    return firstEmpty === -1 ? null : firstEmpty;
  }, [cuts, cutCount, retakeIndex]);

  const filledCount = useMemo(() => cuts.filter(Boolean).length, [cuts]);

  // 타이머 정리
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

  // 업로드한 커스텀 배경 URL 메모리 해제
  useEffect(() => {
    return () => {
      if (customBgUrl) {
        URL.revokeObjectURL(customBgUrl);
      }
    };
  }, [customBgUrl]);

  const handleUploadCustomBg = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        notify('error', '이미지 파일(PNG, JPG, WebP 등)만 배경으로 등록할 수 있습니다.');
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        setCustomBgUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return objectUrl;
        });
        setCustomBgImage(img);
        notify('success', `'${file.name}' 이미지를 배경으로 등록했습니다.`);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        notify('error', '이미지를 불러올 수 없습니다. 다른 파일을 선택해 주세요.');
      };
      img.src = objectUrl;
    },
    [notify]
  );

  // 컷 수 변경 (2~8장)
  const handleChangeCutCount = useCallback((nextCount: CutCount) => {
    setCutCount(nextCount);
    const matchingLayouts = getLayoutsByCutCount(nextCount);
    if (matchingLayouts.length > 0) {
      setSelectedLayoutId(matchingLayouts[0].id);
    }
    setCuts((prev) =>
      Array.from({ length: nextCount }, (_, idx) => prev[idx] ?? null)
    );
    setRetakeIndex((prev) => (prev !== null && prev < nextCount ? prev : null));
  }, []);

  // 실제 프레임 캡처 수행
  const executeCapture = useCallback(
    (targetIndex: number) => {
      const frame = captureCurrentFrame();
      if (!frame) {
        notify('error', '카메라 프레임이 아직 준비되지 않았습니다. 잠시 후 다시 시도해 주세요.');
        return;
      }

      // 셔터 플래시 & 사운드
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

  // 촬영 시작 (즉시 또는 3초/5초 카운트다운)
  const triggerShoot = useCallback(() => {
    if (appMode !== 'capture') return;
    if (webcam.status !== 'ready') return;
    if (countdownValue !== null) return;

    if (activeSlotIndex === null) {
      notify('info', '모든 컷이 채워졌습니다. 다시 찍을 컷을 선택하거나 편집 화면으로 이동해 주세요.');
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

  // 스페이스바 즉시 촬영 (입력창 포커스 중에는 useSpacebar 내부에서 자동 예외 처리)
  useSpacebar(triggerShoot, appMode === 'capture' && webcam.status === 'ready');

  const handleSelectRetake = useCallback((index: number) => {
    clearCountdownTimer();
    setRetakeIndex(index);
    setReturnToEditorAfterRetake(false);
  }, [clearCountdownTimer]);

  const handleRetakeFromEditor = useCallback(
    (index: number) => {
      clearCountdownTimer();
      setRetakeIndex(index);
      setReturnToEditorAfterRetake(true);
      setAppMode('capture');
      notify('info', `${index + 1}번 컷을 다시 촬영합니다. 스페이스바 또는 촬영 버튼을 눌러주세요.`);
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
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* 상단 내비게이션 헤더 */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500 shadow-lg shadow-fuchsia-600/25">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-white">
                누끼네컷 <span className="font-medium text-zinc-400">· AI 포토부스 &amp; 짤 메이커</span>
              </h1>
              <p className="hidden text-[11px] text-zinc-400 sm:block">
                웹캠 실시간 인물 분리 · 2~8컷 인생네컷 &amp; 레트로 밈 합성 스튜디오
              </p>
            </div>
          </div>

          {/* 1단계 촬영 / 2단계 편집 전환 탭 */}
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-xl border border-zinc-800 bg-zinc-900/90 p-1">
              <button
                type="button"
                onClick={() => setAppMode('capture')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  appMode === 'capture'
                    ? 'bg-violet-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-100'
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
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  appMode === 'editor'
                    ? 'bg-violet-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                2. 편집 · 저장
              </button>
            </div>

            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300 xl:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              서버 전송 없음 · 로컬 브라우저 처리
            </span>
          </div>
        </div>
      </header>

      {/* 메인 콘텐츠 영역 */}
      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
        {appMode === 'capture' ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
            {/* 왼쪽: 가로 웹캠 프리뷰 + 촬영 현황 스트립 */}
            <div className="flex flex-col gap-4">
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
                edgeFeatherPx={edgeFeatherPx}
                onChangeEdgeFeather={setEdgeFeatherPx}
                countdownSetting={countdownSetting}
                onChangeCountdown={setCountdownSetting}
                soundEnabled={soundEnabled}
                onToggleSound={() => setSoundEnabled((prev) => !prev)}
                countdownValue={countdownValue}
                isFlashing={isFlashing}
                activeSlotIndex={activeSlotIndex}
                isRetaking={retakeIndex !== null}
                canShoot={webcam.status === 'ready' && activeSlotIndex !== null}
                onShoot={triggerShoot}
                onCancelCountdown={clearCountdownTimer}
              />

              <FilmStripBar
                cutCount={cutCount}
                cuts={cuts}
                activeSlotIndex={activeSlotIndex}
                isSegmentationEnabled={isSegmentationEnabled}
                backgroundPreset={backgroundPreset}
                customBgUrl={customBgUrl}
                onSelectRetake={handleSelectRetake}
                onResetAll={handleResetAllCuts}
                onProceedToEditor={() => {
                  clearCountdownTimer();
                  setAppMode('editor');
                }}
              />
            </div>

            {/* 오른쪽: 배경 테마 / 컷 수·배치 / 프레임 선택 사이드 패널 */}
            <div className="lg:h-[calc(100vh-116px)] lg:sticky lg:top-[76px]">
              <ControlPanel
                cutCount={cutCount}
                onChangeCutCount={handleChangeCutCount}
                selectedLayoutId={selectedLayoutId}
                onSelectLayout={setSelectedLayoutId}
                selectedBackgroundId={selectedBackgroundId}
                onSelectBackground={setSelectedBackgroundId}
                customBgUrl={customBgUrl}
                onUploadCustomBg={handleUploadCustomBg}
                memeText={memeText}
                onChangeMemeText={setMemeText}
                selectedFrameId={selectedFrameId}
                onSelectFrame={setSelectedFrameId}
                isSegmentationEnabled={isSegmentationEnabled}
                onEnableSegmentation={() => setIsSegmentationEnabled(true)}
              />
            </div>
          </div>
        ) : (
          <EditorView
            cutCount={cutCount}
            cuts={cuts}
            layout={layoutPreset}
            frame={framePreset}
            background={backgroundPreset}
            customBgImage={customBgImage}
            customBgUrl={customBgUrl}
            isSegmentationEnabled={isSegmentationEnabled}
            onToggleSegmentation={() => setIsSegmentationEnabled((prev) => !prev)}
            onSelectLayout={setSelectedLayoutId}
            onSelectFrame={setSelectedFrameId}
            onSelectBackground={setSelectedBackgroundId}
            onUploadCustomBg={handleUploadCustomBg}
            footerText={footerText}
            onChangeFooterText={setFooterText}
            showDate={showDate}
            onToggleShowDate={() => setShowDate((prev) => !prev)}
            memeText={memeText}
            onChangeMemeText={setMemeText}
            onBackToCamera={() => setAppMode('capture')}
            onRetakeCut={handleRetakeFromEditor}
            onNotify={notify}
          />
        )}
      </main>

      <ToastContainer toasts={toasts} />
    </div>
  );
}

export default App;
