import {
  Camera,
  FlipHorizontal2,
  Loader2,
  RefreshCw,
  Sparkles,
  Timer,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  Eye,
} from 'lucide-react';
import type { CountdownSeconds } from '../../types/photobooth';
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
  edgeFeatherPx: number;
  onChangeEdgeFeather: (val: number) => void;
  countdownSetting: CountdownSeconds;
  onChangeCountdown: (sec: CountdownSeconds) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  countdownValue: number | null;
  isFlashing: boolean;
  activeSlotIndex: number | null;
  isRetaking: boolean;
  canShoot: boolean;
  onShoot: () => void;
  onCancelCountdown: () => void;
}

const COUNTDOWN_OPTIONS: Array<{ value: CountdownSeconds; label: string }> = [
  { value: 0, label: '즉시' },
  { value: 3, label: '3초' },
  { value: 5, label: '5초' },
];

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
  edgeFeatherPx,
  onChangeEdgeFeather,
  countdownSetting,
  onChangeCountdown,
  soundEnabled,
  onToggleSound,
  countdownValue,
  isFlashing,
  activeSlotIndex,
  isRetaking,
  canShoot,
  onShoot,
  onCancelCountdown,
}: CameraStageProps) {
  const isCountingDown = countdownValue !== null;

  return (
    <div className="flex flex-col gap-3">
      {/* 메인 16:9 가로 웹캠 뷰포트 */}
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">
        {/* MediaPipe 입력용 숨김 video 요소 */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="pointer-events-none absolute h-px w-px opacity-0"
        />

        {/* 실시간 누끼·배경 합성 캔버스 */}
        <canvas
          ref={canvasRef}
          className="h-full w-full object-contain bg-zinc-950"
        />

        {/* 상단 상태 배지 바 */}
        <div className="pointer-events-none absolute inset-x-4 top-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-md ${
                isSegmentationEnabled
                  ? 'border border-violet-400/40 bg-violet-950/75 text-violet-200'
                  : 'border border-zinc-600/50 bg-zinc-900/75 text-zinc-200'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {isSegmentationEnabled ? 'AI 누끼 모드' : '원본 배경 모드'}
            </span>

            {segmentationStatus === 'loading' && isSegmentationEnabled && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-zinc-950/80 px-3 py-1 text-xs font-medium text-amber-200 backdrop-blur-md">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                AI 모델 불러오는 중...
              </span>
            )}

            {isRetaking && activeSlotIndex !== null && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/50 bg-rose-950/85 px-3 py-1 text-xs font-semibold text-rose-200 backdrop-blur-md">
                {activeSlotIndex + 1}번 컷 다시 찍는 중
              </span>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {devices.length > 1 && (
              <div className="flex items-center gap-1.5 rounded-full border border-zinc-700/70 bg-zinc-950/80 px-2.5 py-1 text-xs text-zinc-200 backdrop-blur-md">
                <Video className="h-3.5 w-3.5 text-zinc-400" />
                <select
                  aria-label="카메라 장치 선택"
                  value={selectedDeviceId}
                  onChange={(e) => onSelectDevice(e.target.value)}
                  className="max-w-[160px] truncate bg-transparent text-xs text-zinc-100 outline-none"
                >
                  {devices.map((device) => (
                    <option
                      key={device.deviceId}
                      value={device.deviceId}
                      className="bg-zinc-900 text-zinc-100"
                    >
                      {device.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <span className="hidden items-center gap-1 rounded-full border border-zinc-700/60 bg-zinc-950/75 px-3 py-1 text-xs text-zinc-300 backdrop-blur-md sm:inline-flex">
              <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-100">
                Space
              </kbd>
              <span>로 즉시 촬영</span>
            </span>
          </div>
        </div>

        {/* AI 모델 오류 배너 (원본 촬영은 계속 가능) */}
        {segmentationError && isSegmentationEnabled && (
          <div className="absolute inset-x-4 bottom-4 rounded-xl border border-amber-500/40 bg-zinc-950/90 px-3.5 py-2.5 text-xs text-amber-200 backdrop-blur-md">
            {segmentationError}
          </div>
        )}

        {/* 웹캠 로딩 오버레이 */}
        {webcamStatus === 'loading' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-zinc-950/90 backdrop-blur-sm">
            <Loader2 className="h-9 w-9 animate-spin text-violet-400" />
            <p className="text-sm font-medium text-zinc-200">웹캠을 연결하고 있습니다...</p>
            <p className="text-xs text-zinc-400">브라우저 상단의 카메라 권한 요청을 허용해 주세요.</p>
          </div>
        )}

        {/* 웹캠 오류 / 권한 거부 오버레이 */}
        {webcamStatus === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-zinc-950/95 p-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
              <VideoOff className="h-7 w-7" />
            </div>
            <div className="max-w-md space-y-1.5">
              <h3 className="text-base font-bold text-zinc-100">웹캠을 시작할 수 없습니다</h3>
              <p className="text-sm leading-relaxed text-zinc-400">{webcamError}</p>
            </div>
            <button
              type="button"
              onClick={onRetryWebcam}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
            >
              <RefreshCw className="h-4 w-4" />
              다시 연결 시도
            </button>
          </div>
        )}

        {/* 3 - 2 - 1 카운트다운 오버레이 */}
        {isCountingDown && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/25 backdrop-blur-[1px]">
            <div
              key={countdownValue}
              className="animate-pop-in flex h-32 w-32 items-center justify-center rounded-full border-4 border-white/80 bg-zinc-950/60 text-7xl font-black text-white shadow-[0_0_50px_rgba(139,92,246,0.65)]"
            >
              {countdownValue}
            </div>
            <button
              type="button"
              onClick={onCancelCountdown}
              className="mt-4 rounded-full bg-zinc-950/80 px-4 py-1.5 text-xs font-semibold text-zinc-200 ring-1 ring-white/20 transition hover:bg-zinc-900"
            >
              카운트다운 취소
            </button>
          </div>
        )}

        {/* 셔터 플래시 효과 */}
        {isFlashing && (
          <div className="animate-shutter-flash pointer-events-none absolute inset-0 bg-white" />
        )}
      </div>

      {/* 하단 카메라 컨트롤 바 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/75 px-4 py-3 backdrop-blur-md">
        {/* 왼쪽: 누끼·거울·페더링 컨트롤 */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleSegmentation}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              isSegmentationEnabled
                ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/30 hover:bg-violet-500'
                : 'border border-zinc-700 bg-zinc-800/80 text-zinc-200 hover:bg-zinc-700'
            }`}
          >
            {isSegmentationEnabled ? (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                누끼 ON
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                원본 보기
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMirror}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              isMirrored
                ? 'border-zinc-600 bg-zinc-800 text-zinc-100'
                : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:text-zinc-200'
            }`}
            title="좌우 반전 (거울 모드)"
          >
            <FlipHorizontal2 className="h-3.5 w-3.5" />
            거울 모드
          </button>

          {/* 경계 부드러움(Feathering) 슬라이더 */}
          {isSegmentationEnabled && (
            <label className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950/60 px-3 py-1.5 text-xs text-zinc-300">
              <span className="whitespace-nowrap font-medium text-zinc-400">경계 보정</span>
              <input
                type="range"
                min={0}
                max={10}
                step={1}
                value={edgeFeatherPx}
                onChange={(e) => onChangeEdgeFeather(Number(e.target.value))}
                className="h-1.5 w-20 accent-violet-500"
              />
              <span className="w-6 text-right font-mono text-[11px] text-zinc-300">
                {edgeFeatherPx}px
              </span>
            </label>
          )}
        </div>

        {/* 중앙: 메인 셔터 버튼 */}
        <button
          type="button"
          disabled={!canShoot || isCountingDown}
          onClick={onShoot}
          className="group relative inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-fuchsia-600/25 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Camera className="h-4 w-4 transition-transform group-hover:scale-110" />
          <span>
            {isCountingDown
              ? `촬영 준비 중 (${countdownValue})`
              : isRetaking && activeSlotIndex !== null
                ? `${activeSlotIndex + 1}번 컷 다시 찍기`
                : activeSlotIndex !== null
                  ? `${activeSlotIndex + 1}번 컷 촬영하기`
                  : '모든 컷 촬영 완료'}
          </span>
        </button>

        {/* 오른쪽: 타이머 + 사운드 */}
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl border border-zinc-800 bg-zinc-950/70 p-0.5">
            <span className="px-2 text-zinc-400" title="카운트다운 타이머">
              <Timer className="h-3.5 w-3.5" />
            </span>
            {COUNTDOWN_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeCountdown(opt.value)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  countdownSetting === opt.value
                    ? 'bg-zinc-700 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950/70 text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
            title={soundEnabled ? '셔터음 끄기' : '셔터음 켜기'}
            aria-label={soundEnabled ? '셔터음 끄기' : '셔터음 켜기'}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-zinc-500" />}
          </button>
        </div>
      </div>
    </div>
  );
}
