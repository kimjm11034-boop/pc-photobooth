import {
  FlipHorizontal2,
  Loader2,
  RefreshCw,
  Sparkles,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  Eye,
} from 'lucide-react';
import type { SegmentationQuality } from '../../types/photobooth';
import type { SegmentationStatus } from '../../hooks/useSegmentation';
import type { WebcamDevice, WebcamStatus } from '../../hooks/useWebcam';

interface CameraStageProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  webcamStatus: WebcamStatus;
  webcamError: string | null;
  devices: WebcamDevice[];
  selectedDeviceId: string;
  onSelectDevice: (deviceId: string) => void;
  onRetryWebcam: () => void;
  segmentationStatus: SegmentationStatus;
  segmentationError: string | null;
  isMirrored: boolean;
  onToggleMirror: () => void;
  isSegmentationEnabled: boolean;
  onToggleSegmentation: () => void;
  segmentationQuality: SegmentationQuality;
  soundEnabled: boolean;
  onToggleSound: () => void;
  countdownValue: number | null;
  isFlashing: boolean;
  activeSlotIndex: number | null;
  isRetaking: boolean;
  onCancelCountdown: () => void;
}

export function CameraStage({
  videoRef,
  canvasRef,
  webcamStatus,
  webcamError,
  devices,
  selectedDeviceId,
  onSelectDevice,
  onRetryWebcam,
  segmentationStatus,
  segmentationError,
  isMirrored,
  onToggleMirror,
  isSegmentationEnabled,
  onToggleSegmentation,
  segmentationQuality,
  soundEnabled,
  onToggleSound,
  countdownValue,
  isFlashing,
  activeSlotIndex,
  isRetaking,
  onCancelCountdown,
}: CameraStageProps) {
  const isCountingDown = countdownValue !== null;

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-slate-950 ring-1 ring-slate-200/80">
      {/* MediaPipe 입력용 숨김 video 요소 */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className="pointer-events-none absolute h-px w-px opacity-0"
      />

      {/* 실시간 누끼·배경·짤 레이어 합성 캔버스 */}
      <canvas ref={canvasRef} className="h-full w-full bg-slate-950 object-contain" />

      {/* 상단 미니 플로팅 상태 바 */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSegmentation}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold shadow-sm backdrop-blur-md transition ${
              isSegmentationEnabled
                ? 'bg-violet-600/90 text-white hover:bg-violet-500'
                : 'bg-white/90 text-slate-800 hover:bg-white'
            }`}
          >
            {isSegmentationEnabled ? (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                정밀 누끼 ({segmentationQuality === 'accurate' ? '고정밀' : '고속'})
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                원본 배경
              </>
            )}
          </button>

          {segmentationStatus === 'loading' && isSegmentationEnabled && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-amber-700 shadow-sm backdrop-blur-md">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              AI 모델 준비 중...
            </span>
          )}

          {isRetaking && activeSlotIndex !== null && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm">
              {activeSlotIndex + 1}번 컷 다시 찍는 중
            </span>
          )}
        </div>

        {/* 우측 퀵 버튼 (카메라 장치, 거울, 사운드) */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {devices.length > 1 && (
            <div className="flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs text-slate-800 shadow-sm backdrop-blur-md">
              <Video className="h-3.5 w-3.5 text-slate-500" />
              <select
                aria-label="카메라 장치 선택"
                value={selectedDeviceId}
                onChange={(e) => onSelectDevice(e.target.value)}
                className="max-w-[140px] truncate bg-transparent text-xs font-semibold text-slate-800 outline-none"
              >
                {devices.map((device) => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleMirror}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold shadow-sm backdrop-blur-md transition ${
              isMirrored
                ? 'bg-white/90 text-slate-900 hover:bg-white'
                : 'bg-slate-900/75 text-slate-200 hover:bg-slate-900'
            }`}
            title="좌우 반전 (거울 모드)"
          >
            <FlipHorizontal2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">거울</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-sm backdrop-blur-md transition hover:bg-white"
            title={soundEnabled ? '셔터음 끄기' : '셔터음 켜기'}
            aria-label={soundEnabled ? '셔터음 끄기' : '셔터음 켜기'}
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-slate-400" />}
          </button>
        </div>
      </div>

      {/* 하단 우측 단축키 힌트 */}
      <div className="pointer-events-none absolute bottom-3 right-3 hidden items-center gap-1.5 rounded-full bg-slate-950/65 px-3 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-md sm:inline-flex">
        <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">Space</kbd>
        <span>촬영</span>
        <span className="opacity-40">·</span>
        <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">Ctrl+V</kbd>
        <span>이미지 복붙</span>
      </div>

      {segmentationError && isSegmentationEnabled && (
        <div className="absolute inset-x-3 bottom-3 rounded-xl border border-amber-200 bg-white/95 px-3.5 py-2 text-xs font-medium text-amber-800 shadow-lg">
          {segmentationError}
        </div>
      )}

      {webcamStatus === 'loading' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/90 text-white backdrop-blur-sm">
          <Loader2 className="h-9 w-9 animate-spin text-violet-400" />
          <p className="text-sm font-bold">웹캠을 연결하고 있습니다...</p>
          <p className="text-xs text-slate-400">브라우저 상단의 카메라 권한을 허용해 주세요.</p>
        </div>
      )}

      {webcamStatus === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950/95 p-6 text-center text-white">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <VideoOff className="h-7 w-7" />
          </div>
          <div className="max-w-md space-y-1.5">
            <h3 className="text-base font-bold">웹캠을 시작할 수 없습니다</h3>
            <p className="text-sm leading-relaxed text-slate-400">{webcamError}</p>
          </div>
          <button
            type="button"
            onClick={onRetryWebcam}
            className="inline-flex items-center gap-2 rounded-full bg-violet-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-violet-500"
          >
            <RefreshCw className="h-4 w-4" />
            다시 연결 시도
          </button>
        </div>
      )}

      {isCountingDown && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/25 backdrop-blur-[1px]">
          <div
            key={countdownValue}
            className="animate-pop-in flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-slate-950/65 text-6xl font-black text-white shadow-[0_0_50px_rgba(124,58,237,0.65)]"
          >
            {countdownValue}
          </div>
          <button
            type="button"
            onClick={onCancelCountdown}
            className="mt-4 rounded-full bg-white/95 px-4 py-1.5 text-xs font-bold text-slate-800 shadow-lg transition hover:bg-white"
          >
            취소
          </button>
        </div>
      )}

      {isFlashing && (
        <div className="animate-shutter-flash pointer-events-none absolute inset-0 bg-white" />
      )}
    </div>
  );
}
