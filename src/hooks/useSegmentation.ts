import { useCallback, useEffect, useRef, useState } from 'react';
import type { BackgroundPreset, MemeOverlayLayer, SegmentationQuality } from '../types/photobooth';
import { drawMemeLayers } from '../utils/memeLayers';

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

/** 알파 매트 정밀 후처리 해상도 (고속·고정밀 균형) */
const MASK_PROC_W = 320;
const MASK_PROC_H = 180;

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
  segmentationQuality: SegmentationQuality;
  /** 배경 컷 임계값 (0.25 ~ 0.75, 높을수록 주변 배경 잔상 강하게 제거) */
  cutThreshold: number;
  /** 경계 부드러움(px) */
  edgeFeatherPx: number;
  backgroundPreset: BackgroundPreset;
  customBgImage: HTMLImageElement | null;
  memeFields: Record<string, string>;
  memeLayers: MemeOverlayLayer[];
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
  segmentationQuality,
  cutThreshold,
  edgeFeatherPx,
  backgroundPreset,
  customBgImage,
  memeFields,
  memeLayers,
}: UseSegmentationParams): UseSegmentationResult {
  const [segmentationStatus, setSegmentationStatus] = useState<SegmentationStatus>('idle');
  const [segmentationError, setSegmentationError] = useState<string | null>(null);

  const segmenterRef = useRef<SelfieSegmentationInstance | null>(null);
  const refinedMaskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const personCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevAlphaRef = useRef<Float32Array | null>(null);
  const isSendingRef = useRef(false);

  const optionsRef = useRef({
    isMirrored,
    isSegmentationEnabled,
    segmentationQuality,
    cutThreshold,
    edgeFeatherPx,
    backgroundPreset,
    customBgImage,
    memeFields,
    memeLayers,
  });

  useEffect(() => {
    optionsRef.current = {
      isMirrored,
      isSegmentationEnabled,
      segmentationQuality,
      cutThreshold,
      edgeFeatherPx,
      backgroundPreset,
      customBgImage,
      memeFields,
      memeLayers,
    };
  }, [
    isMirrored,
    isSegmentationEnabled,
    segmentationQuality,
    cutThreshold,
    edgeFeatherPx,
    backgroundPreset,
    customBgImage,
    memeFields,
    memeLayers,
  ]);

  // 정밀도 모델(0: 256x256 고정밀 / 1: 144x256 고속) 실시간 반영
  useEffect(() => {
    if (segmenterRef.current) {
      segmenterRef.current.setOptions({
        modelSelection: segmentationQuality === 'accurate' ? 0 : 1,
        selfieMode: false,
      });
      prevAlphaRef.current = null;
    }
  }, [segmentationQuality]);

  const ensureAuxCanvas = useCallback(
    (ref: React.MutableRefObject<HTMLCanvasElement | null>, w: number, h: number) => {
      if (!ref.current) {
        ref.current = document.createElement('canvas');
      }
      if (ref.current.width !== w || ref.current.height !== h) {
        ref.current.width = w;
        ref.current.height = h;
      }
      return ref.current;
    },
    []
  );

  /**
   * MediaPipe 원시 마스크에
   * 1) 적응형 프레임 시간 보정(Temporal EMA - 경계 떨림 제거)
   * 2) Smoothstep 임계값 커브(주변 반투명 배경 잔상/후광 깔끔 제거)
   * 3) 경계 1px 수축(Erosion 유사 효과)로 머리카락·어깨 라인 정확도 향상
   */
  const refineSegmentationMask = useCallback(
    (rawMask: CanvasImageSource, threshold: number): HTMLCanvasElement => {
      const procCanvas = ensureAuxCanvas(refinedMaskCanvasRef, MASK_PROC_W, MASK_PROC_H);
      const ctx = procCanvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return procCanvas;

      ctx.clearRect(0, 0, MASK_PROC_W, MASK_PROC_H);
      ctx.drawImage(rawMask, 0, 0, MASK_PROC_W, MASK_PROC_H);

      const imgData = ctx.getImageData(0, 0, MASK_PROC_W, MASK_PROC_H);
      const data = imgData.data;
      const total = MASK_PROC_W * MASK_PROC_H;

      let prev = prevAlphaRef.current;
      if (!prev || prev.length !== total) {
        prev = new Float32Array(total);
        prevAlphaRef.current = prev;
      }

      // Smoothstep 경계 구간 (반투명 배경 잔상을 깔끔하게 컷하면서 머리카락 경계는 자연스럽게 유지)
      const softness = 0.14;
      const low = Math.max(0.06, threshold - softness);
      const high = Math.min(0.96, threshold + softness);
      const invSpan = 1 / Math.max(0.01, high - low);

      for (let i = 0; i < total; i++) {
        const idx = i * 4;
        // MediaPipe SelfieSegmentation 마스크는 alpha 및 R 채널에 신뢰도 저장
        const rawAlpha = Math.max(data[idx], data[idx + 3]) / 255;
        const p = prev[i];
        const diff = Math.abs(rawAlpha - p);

        // 움직임이 적으면 강하게 안정화(떨림 제거), 움직임이 크면 즉시 추적(잔상 방지)
        const blend = diff < 0.28 ? 0.58 : 0.9;
        const smoothed = p + (rawAlpha - p) * blend;
        prev[i] = smoothed;

        let out = 0;
        if (smoothed <= low) {
          out = 0;
        } else if (smoothed >= high) {
          out = 1;
        } else {
          const t = (smoothed - low) * invSpan;
          out = t * t * (3 - 2 * t);
        }

        const alphaByte = Math.round(out * 255);
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = alphaByte;
      }

      ctx.putImageData(imgData, 0, 0);
      return procCanvas;
    },
    [ensureAuxCanvas]
  );

  /** 정제된 마스크 + 미세 페더링으로 투명 인물 누끼 캔버스를 생성합니다. */
  const buildPersonCutout = useCallback(
    (
      videoOrImage: CanvasImageSource,
      refinedMask: CanvasImageSource,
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
        maskCtx.imageSmoothingEnabled = true;
        maskCtx.imageSmoothingQuality = 'high';
        if (featherPx > 0) {
          maskCtx.filter = `blur(${featherPx}px)`;
        }
        if (mirrored) {
          maskCtx.translate(w, 0);
          maskCtx.scale(-1, 1);
        }
        maskCtx.drawImage(refinedMask, 0, 0, w, h);
        maskCtx.restore();
      }

      const personCanvas = ensureAuxCanvas(personCanvasRef, w, h);
      const personCtx = personCanvas.getContext('2d');
      if (personCtx) {
        personCtx.save();
        personCtx.clearRect(0, 0, w, h);
        personCtx.drawImage(maskCanvas, 0, 0, w, h);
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
    (sourceImage: CanvasImageSource, refinedMask: CanvasImageSource | null, w: number, h: number) => {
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
        memeFields: fields,
        memeLayers: layers,
      } = optionsRef.current;

      ctx.save();
      ctx.clearRect(0, 0, w, h);

      if (segEnabled && refinedMask) {
        bgPreset.drawBackground(ctx, w, h, { customImage: customImg, memeFields: fields });
        drawMemeLayers(ctx, w, h, layers, 'behind');
        const personCanvas = buildPersonCutout(sourceImage, refinedMask, w, h, mirrored, featherPx);
        ctx.drawImage(personCanvas, 0, 0, w, h);
        bgPreset.drawForegroundOverlay?.(ctx, w, h, { customImage: customImg, memeFields: fields });
        drawMemeLayers(ctx, w, h, layers, 'front');
      } else {
        ctx.save();
        if (mirrored) {
          ctx.translate(w, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(sourceImage, 0, 0, w, h);
        ctx.restore();
        drawMemeLayers(ctx, w, h, layers, 'front');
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

        segmenter.setOptions({
          modelSelection: optionsRef.current.segmentationQuality === 'accurate' ? 0 : 1,
          selfieMode: false,
        });

        segmenter.onResults((results) => {
          const video = videoRef.current;
          const w = video?.videoWidth || 1280;
          const h = video?.videoHeight || 720;

          const refined = refineSegmentationMask(
            results.segmentationMask,
            optionsRef.current.cutThreshold
          );

          renderPreviewFrame(results.image, refined, w, h);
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
  }, [isActive, isCameraReady, refineSegmentationMask, renderPreviewFrame, videoRef]);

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

  /** 현재 웹캠 프레임에서 원본(raw)과 정밀 투명 누끼(cutout)를 동시에 캡처합니다. */
  const captureCurrentFrame = useCallback((): CapturedFrameResult | null => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || video.videoWidth === 0) return null;

    const w = video.videoWidth;
    const h = video.videoHeight;
    const { isMirrored: mirrored, edgeFeatherPx: featherPx } = optionsRef.current;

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

    let cutoutDataUrl: string | null = null;
    if (refinedMaskCanvasRef.current) {
      const personCanvas = buildPersonCutout(
        video,
        refinedMaskCanvasRef.current,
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
