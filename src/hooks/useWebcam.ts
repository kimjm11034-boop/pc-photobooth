import { useCallback, useEffect, useRef, useState } from 'react';

export type WebcamStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface WebcamDevice {
  deviceId: string;
  label: string;
}

export interface UseWebcamResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: WebcamStatus;
  errorMessage: string | null;
  devices: WebcamDevice[];
  selectedDeviceId: string;
  selectDevice: (deviceId: string) => void;
  retry: () => void;
  resolution: { width: number; height: number } | null;
}

function getFriendlyWebcamError(err: unknown): string {
  if (!(err instanceof Error)) {
    return '웹캠을 시작하는 중 알 수 없는 오류가 발생했습니다.';
  }

  switch (err.name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return '카메라 접근 권한이 거부되었습니다. 브라우저 주소창 왼쪽의 카메라 권한을 허용한 뒤 다시 시도해 주세요.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return '연결된 웹캠을 찾을 수 없습니다. 카메라 연결 상태를 확인해 주세요.';
    case 'NotReadableError':
    case 'TrackStartError':
      return '웹캠이 다른 프로그램(Zoom, Discord 등)에서 사용 중입니다. 종료 후 다시 시도해 주세요.';
    case 'OverconstrainedError':
      return '요청한 해상도를 지원하는 카메라를 찾지 못했습니다. 기본 설정으로 다시 시도해 주세요.';
    default:
      return `웹캠 연결에 실패했습니다. (${err.message})`;
  }
}

export function useWebcam(enabled = true): UseWebcamResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [status, setStatus] = useState<WebcamStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [devices, setDevices] = useState<WebcamDevice[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [resolution, setResolution] = useState<{ width: number; height: number } | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = all
        .filter((d) => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `웹캠 ${idx + 1}`,
        }));
      setDevices(videoInputs);
    } catch {
      // 장치 목록 조회 실패는 무시
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      stopStream();
      setStatus('idle');
      return;
    }

    let cancelled = false;

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('error');
        setErrorMessage(
          '현재 브라우저에서 웹캠 API를 사용할 수 없습니다. HTTPS 또는 localhost 환경에서 접속해 주세요.'
        );
        return;
      }

      setStatus('loading');
      setErrorMessage(null);
      stopStream();

      const videoConstraints: MediaTrackConstraints = {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 },
        ...(selectedDeviceId
          ? { deviceId: { exact: selectedDeviceId } }
          : { facingMode: 'user' }),
      };

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        const activeTrack = stream.getVideoTracks()[0];
        const settings = activeTrack?.getSettings();
        if (settings?.deviceId && !selectedDeviceId) {
          setSelectedDeviceId(settings.deviceId);
        }

        const videoEl = videoRef.current;
        if (videoEl) {
          videoEl.srcObject = stream;
          await new Promise<void>((resolve, reject) => {
            const onLoaded = () => {
              videoEl.removeEventListener('loadedmetadata', onLoaded);
              videoEl.removeEventListener('error', onError);
              resolve();
            };
            const onError = () => {
              videoEl.removeEventListener('loadedmetadata', onLoaded);
              videoEl.removeEventListener('error', onError);
              reject(new Error('비디오 스트림을 재생할 수 없습니다.'));
            };
            videoEl.addEventListener('loadedmetadata', onLoaded);
            videoEl.addEventListener('error', onError);
          });

          if (cancelled) return;
          await videoEl.play();
          setResolution({
            width: videoEl.videoWidth || 1280,
            height: videoEl.videoHeight || 720,
          });
        }

        await refreshDevices();
        if (!cancelled) {
          setStatus('ready');
        }
      } catch (err) {
        if (!cancelled) {
          setStatus('error');
          setErrorMessage(getFriendlyWebcamError(err));
        }
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [enabled, selectedDeviceId, retryToken, stopStream, refreshDevices]);

  const selectDevice = useCallback((deviceId: string) => {
    setSelectedDeviceId(deviceId);
  }, []);

  const retry = useCallback(() => {
    setRetryToken((prev) => prev + 1);
  }, []);

  return {
    videoRef,
    status,
    errorMessage,
    devices,
    selectedDeviceId,
    selectDevice,
    retry,
    resolution,
  };
}
