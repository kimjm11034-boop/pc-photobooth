import { useCallback, useEffect, useRef, useState } from 'react';
import type { BackgroundPreset } from '../types/photobooth';

/** MediaPipe SelfieSegmentation 전역 타입 선언 */
interface SelfieSegmentationResults {
  image: CanvasImageSource;
  segmentationMask: CanvasImageSource;
}

interface SelfieSegmentationInstance {
  setOptions: (options: { modelSelection: 0 | 1; selfieMode?: boolean }) => void;
  onResults: (callback: (results: SelfieSegmentationResults) => void) => void;
  send: (input: { image: HTMLVideoElement }) => Promise<void>;
  close: () => Promise<void>;
}

interface SelfieSegmentationConstructor {
  new (config: { locateFile: (file: string) => string }): SelfieSegmentationInstance;
}

declare global {
  interface Window {
    SelfieSegmentation?: SelfieSegmentationConstructor;
  }
}

let scriptLoadPromise: Promise<SelfieSegmentationConstructor> | null = null;

const MEDIAPIPE_BASE = `${import.meta.env.BASE_URL}mediapipe/selfie_segmentation`;

function loadSelfieSegmentationScript(): Promise<SelfieSegmentationConstructor> {
  if (window.SelfieSegmentation) {
    return Promise.resolve(window.SelfieSegmentation);
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  scriptLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${MEDIAPIPE_BASE}/selfie_segmentation.js`;
    script.async = true;
    script.onload = () => {
      if (window.SelfieSegmentation) {
        resolve(window.SelfieSegmentation);
      } else {
        scriptLoadPromise = null;
        reject(new Error('MediaPipe SelfieSegmentation 생성자를 찾을 수 없습니다.'));
      }
    };
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error('MediaPipe 세그멘테이션 스크립트 로드에 실패했습니다.'));
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

export type SegmentationStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface UseSegmentationParams {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  isCameraReady: boolean;
  isActive: boolean;
  isMirrored: boolean;
  isSegmentationEnabled: boolean;
  edgeFeatherPx: number;
  backgroundPreset: BackgroundPreset;
  customBgImage: HTMLImageElement | null;
  memeText: string;
}

export interface CapturedFrameResult {
  rawDataUrl: string;
  cutoutDataUrl: string | null;
}

export interface UseSegmentationResult {
  segmentationStatus: SegmentationStatus;
  segmentationError: string | null;
  captureCurrentFrame: () => CapturedFrameResult | null;
}

export function useSegmentation({
  videoRef,
  canvasRef,
  isCameraReady,
  isActive,
  isMirrored,
  isSegmentationEnabled,
  edgeFeatherPx,
  backgroundPreset,
  customBgImage,
  memeText,
}: UseSegmentationParams): UseSegmentationResult {
  const [segmentationStatus, setSegmentationStatus] = useState<SegmentationStatus>('idle');
  const [segmentationError, setSegmentationError] = useState<string | null>(null);

  const segmenterRef = useRef<SelfieSegmentationInstance | null>(null);
  const latestMaskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const personCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isSendingRef = useRef(false);

  // 렌더링 루프가 최신 옵션에 즉시 접근하도록 ref 동기화
  const optionsRef = useRef({
    isMirrored,
    isSegmentationEnabled,
    edgeFeatherPx,
    backgroundPreset,
    customBgImage,
    memeText,
  });

  useEffect(() => {
    optionsRef.current = {
      isMirrored,
      isSegmentationEnabled,
      edgeFeatherPx,
      backgroundPreset,
      customBgImage,
      memeText,
    };
  }, [isMirrored, isSegmentationEnabled, edgeFeatherPx, backgroundPreset, customBgImage, memeText]);

  const ensureAuxCanvas = useCallback((ref: React.MutableRefObject<HTMLCanvasElement | null>, w: number, h: number) => {
    if (!ref.current) {
      ref.current = document.createElement('canvas');
    }
    if (ref.current.width !== w || ref.current.height !== h) {
      ref.current.width = w;
      ref.current.height = h;
    }
    return ref.current;
  }, []);

  /** 부드러운 가장자리(Feathering)가 적용된 투명 인물 누끼 캔버스를 생성합니다. */
  const buildPersonCutout = useCallback(
    (
      videoOrImage: CanvasImageSource,
      maskSource: CanvasImageSource,
      w: number,
      h: number,
      mirrored: boolean,
      featherPx: number
    ): HTMLCanvasElement => {
      const maskCanvas = ensureAuxCanvas(maskCanvasRef, w, h);
      const maskCtx = maskCanvas.getContext('2d');
      if (maskCtx) {
        maskCtx.save();
        maskCtx.clearRect(0, 0, w, h);
        if (featherPx > 0) {
          maskCtx.filter = `blur(${featherPx}px)`;
        }
        if (mirrored) {
          maskCtx.translate(w, 0);
          maskCtx.scale(-1, 1);
        }
        maskCtx.drawImage(maskSource, 0, 0, w, h);
        maskCtx.restore();
      }

      const personCanvas = ensureAuxCanvas(personCanvasRef, w, h);
      const personCtx = personCanvas.getContext('2d');
      if (personCtx) {
        personCtx.save();
        personCtx.clearRect(0, 0, w, h);
        // 1) 블러 처리된 인물 마스크 그리기
        personCtx.drawImage(maskCanvas, 0, 0, w, h);
        // 2) 마스크 영역 내부에만 원본 인물 영상 채우기
        personCtx.globalCompositeOperation = 'source-in';
        if (mirrored) {
          personCtx.translate(w, 0);
          personCtx.scale(-1, 1);
        }
        personCtx.drawImage(videoOrImage, 0, 0, w, h);
        personCtx.restore();
      }

      return personCanvas;
    },
    [ensureAuxCanvas]
  );

  /** 프리뷰 캔버스에 현재 프레임을 합성해 렌더링합니다. */
  const renderPreviewFrame = useCallback(
    (sourceImage: CanvasImageSource, maskSource: CanvasImageSource | null, w: number, h: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const {
        isMirrored: mirrored,
        isSegmentationEnabled: segEnabled,
        edgeFeatherPx: featherPx,
        backgroundPreset: bgPreset,
        customBgImage: customImg,
        memeText: caption,
      } = optionsRef.current;

      ctx.save();
      ctx.clearRect(0, 0, w, h);

      if (segEnabled && maskSource) {
        // 1. 선택한 배경 그리기
        bgPreset.drawBackground(ctx, w, h, { customImage: customImg, memeText: caption });

        // 2. 페더링된 인물 누끼 합성
        const personCanvas = buildPersonCutout(sourceImage, maskSource, w, h, mirrored, featherPx);
        ctx.drawImage(personCanvas, 0, 0, w, h);

        // 3. 밈 전경 오버레이(뉴스 자막, 집중선, 윈도우98 창 등)
        bgPreset.drawForegroundOverlay?.(ctx, w, h, { customImage: customImg, memeText: caption });
      } else {
        // 원본 배경 모드
        ctx.save();
        if (mirrored) {
          ctx.translate(w, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(sourceImage, 0, 0, w, h);
        ctx.restore();
      }

      ctx.restore();
    },
    [buildPersonCutout, canvasRef]
  );

  // MediaPipe 모델 초기화 (최초 1회)
  useEffect(() => {
    if (!isActive || !isCameraReady) return;

    let cancelled = false;

    async function initSegmenter() {
      if (segmenterRef.current) {
        setSegmentationStatus('ready');
        return;
      }

      setSegmentationStatus('loading');
      setSegmentationError(null);

      try {
        const SelfieSegmentation = await loadSelfieSegmentationScript();
        if (cancelled) return;

        const segmenter = new SelfieSegmentation({
          locateFile: (file) => `${MEDIAPIPE_BASE}/${file}`,
        });

        // modelSelection: 1 (가로 노트북/데스크탑 웹캠에 최적화된 고속 Landscape 모델)
        segmenter.setOptions({
          modelSelection: 1,
          selfieMode: false,
        });

        segmenter.onResults((results) => {
          const video = videoRef.current;
          const w = video?.videoWidth || 1280;
          const h = video?.videoHeight || 720;

          // 최근 마스크를 별도 캔버스에 보관해 촬영 시 즉시 사용
          const latestMask = ensureAuxCanvas(latestMaskCanvasRef, w, h);
          const lCtx = latestMask.getContext('2d');
          if (lCtx) {
            lCtx.clearRect(0, 0, w, h);
            lCtx.drawImage(results.segmentationMask, 0, 0, w, h);
          }

          renderPreviewFrame(results.image, results.segmentationMask, w, h);
        });

        segmenterRef.current = segmenter;
        if (!cancelled) {
          setSegmentationStatus('ready');
        }
      } catch (err) {
        if (!cancelled) {
          setSegmentationStatus('error');
          setSegmentationError(
            err instanceof Error
              ? err.message
              : 'AI 누끼 모델을 불러오지 못했습니다. 원본 카메라 모드로 계속 촬영할 수 있습니다.'
          );
        }
      }
    }

    void initSegmenter();

    return () => {
      cancelled = true;
    };
  }, [isActive, isCameraReady, ensureAuxCanvas, renderPreviewFrame, videoRef]);

  // 언마운트 시 MediaPipe 인스턴스 정리
  useEffect(() => {
    return () => {
      if (segmenterRef.current) {
        void segmenterRef.current.close();
        segmenterRef.current = null;
      }
    };
  }, []);

  // 실시간 프레임 루프
  useEffect(() => {
    if (!isActive || !isCameraReady) return;

    let rafId = 0;
    let stopped = false;

    const tick = async () => {
      if (stopped) return;
      const video = videoRef.current;
      if (video && video.readyState >= 2 && video.videoWidth > 0) {
        const w = video.videoWidth;
        const h = video.videoHeight;

        if (optionsRef.current.isSegmentationEnabled && segmenterRef.current) {
          if (!isSendingRef.current) {
            isSendingRef.current = true;
            try {
              await segmenterRef.current.send({ image: video });
            } catch {
              // 일시적 프레임 드롭 시 원본으로 폴백 렌더링
              renderPreviewFrame(video, null, w, h);
            } finally {
              isSendingRef.current = false;
            }
          }
        } else {
          renderPreviewFrame(video, null, w, h);
        }
      }

      if (!stopped) {
        rafId = requestAnimationFrame(() => {
          void tick();
        });
      }
    };

    rafId = requestAnimationFrame(() => {
      void tick();
    });

    return () => {
      stopped = true;
      cancelAnimationFrame(rafId);
    };
  }, [isActive, isCameraReady, renderPreviewFrame, videoRef]);

  /** 현재 웹캠 프레임에서 원본(raw)과 투명 누끼(cutout)를 동시에 캡처합니다. */
  const captureCurrentFrame = useCallback((): CapturedFrameResult | null => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || video.videoWidth === 0) return null;

    const w = video.videoWidth;
    const h = video.videoHeight;
    const { isMirrored: mirrored, edgeFeatherPx: featherPx } = optionsRef.current;

    // 1) 원본 프레임 (좌우 반전 적용)
    const rawCanvas = document.createElement('canvas');
    rawCanvas.width = w;
    rawCanvas.height = h;
    const rawCtx = rawCanvas.getContext('2d');
    if (!rawCtx) return null;

    rawCtx.save();
    if (mirrored) {
      rawCtx.translate(w, 0);
      rawCtx.scale(-1, 1);
    }
    rawCtx.drawImage(video, 0, 0, w, h);
    rawCtx.restore();
    const rawDataUrl = rawCanvas.toDataURL('image/jpeg', 0.94);

    // 2) 투명 인물 누끼 PNG (최신 마스크가 존재하는 경우)
    let cutoutDataUrl: string | null = null;
    if (latestMaskCanvasRef.current) {
      const personCanvas = buildPersonCutout(
        video,
        latestMaskCanvasRef.current,
        w,
        h,
        mirrored,
        featherPx
      );
      cutoutDataUrl = personCanvas.toDataURL('image/png');
    }

    return {
      rawDataUrl,
      cutoutDataUrl,
    };
  }, [buildPersonCutout, videoRef]);

  return {
    segmentationStatus,
    segmentationError,
    captureCurrentFrame,
  };
}
