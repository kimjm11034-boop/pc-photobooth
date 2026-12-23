import { useCallback, useEffect, useRef, useState } from 'react';
import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';
import type { BackgroundPreset, MemeOverlayLayer } from '../types/photobooth';
import { drawMemeLayers } from '../utils/memeLayers';

const BASE_URL = import.meta.env.BASE_URL;
const TASKS_WASM_DIR = `${BASE_URL}mediapipe/tasks-vision/wasm`;
const MULTICLASS_MODEL_URL = `${BASE_URL}mediapipe/selfie_multiclass_256x256.tflite`;

export type SegmentationStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface UseSegmentationParams {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  isCameraReady: boolean;
  isActive: boolean;
  isMirrored: boolean;
  isSegmentationEnabled: boolean;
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

/**
 * 6-클래스(배경/머리카락/몸피부/얼굴피부/옷/액세서리) 신뢰도 마스크에서
 * 수동 설정 없이 자동으로:
 * 1) 연결 요소 분석(BFS)으로 인물과 떨어진 배경 잡물체(의자·커튼·벽·포스터 등) 완전 제거
 * 2) 머리카락은 부드럽게, 어깨·옷·배경 경계는 단단하게 컷(후광/잔상 차단)
 * 3) 적응형 프레임 안정화(EMA)로 떨림 없는 정밀 알파 매트 생성
 */
function buildAutoRefinedMask(
  bgProb: Float32Array,
  hairProb: Float32Array | null,
  w: number,
  h: number,
  prevAlpha: Float32Array,
  labels: Int32Array,
  queue: Int32Array,
  outRgba: Uint8ClampedArray
) {
  const total = w * h;
  labels.fill(0);

  // 1) 코어 인물 이진화 후 연결 요소(Connected Components) 탐색
  //    배경 잡물체(의자 등받이, 문, 벽 장식 등)는 인물과 분리되어 있으므로 자동 필터링됨
  let compCount = 0;
  const compAreas: number[] = [0];
  const compScores: number[] = [0];
  const compTouchesLower: boolean[] = [false];

  const lowerThresholdY = Math.floor(h * 0.48);

  for (let i = 0; i < total; i++) {
    if (labels[i] !== 0) continue;
    // 코어 인물 임계값: 배경 확률 < 0.44 (즉 인물 확률 > 0.56)
    if (bgProb[i] >= 0.44) continue;

    compCount += 1;
    let head = 0;
    let tail = 0;
    queue[tail++] = i;
    labels[i] = compCount;

    let area = 0;
    let centerWeightSum = 0;
    let touchesLower = false;

    while (head < tail) {
      const idx = queue[head++];
      area += 1;

      const x = idx % w;
      const y = (idx - x) / w;
      if (y >= lowerThresholdY) touchesLower = true;

      // 화면 중앙~하단에 위치한 인물일수록 높은 가중치 부여
      const nx = (x / w - 0.5) * 2; // -1 ~ 1
      const ny = y / h; // 0 ~ 1
      centerWeightSum += (1.25 - Math.abs(nx) * 0.6) * (0.6 + ny * 0.7);

      // 4-방향 이웃 탐색
      if (x > 0) {
        const n = idx - 1;
        if (labels[n] === 0 && bgProb[n] < 0.44) {
          labels[n] = compCount;
          queue[tail++] = n;
        }
      }
      if (x + 1 < w) {
        const n = idx + 1;
        if (labels[n] === 0 && bgProb[n] < 0.44) {
          labels[n] = compCount;
          queue[tail++] = n;
        }
      }
      if (y > 0) {
        const n = idx - w;
        if (labels[n] === 0 && bgProb[n] < 0.44) {
          labels[n] = compCount;
          queue[tail++] = n;
        }
      }
      if (y + 1 < h) {
        const n = idx + w;
        if (labels[n] === 0 && bgProb[n] < 0.44) {
          labels[n] = compCount;
          queue[tail++] = n;
        }
      }
    }

    compAreas.push(area);
    compScores.push(centerWeightSum);
    compTouchesLower.push(touchesLower);
  }

  // 주 인물 컴포넌트 선정
  let mainComp = 0;
  let bestScore = 0;
  for (let c = 1; c <= compCount; c++) {
    if (compScores[c] > bestScore) {
      bestScore = compScores[c];
      mainComp = c;
    }
  }

  const mainArea = mainComp > 0 ? compAreas[mainComp] : 0;
  const keepComp = new Uint8Array(compCount + 1);
  if (mainComp > 0 && mainArea >= total * 0.015) {
    keepComp[mainComp] = 1;
    // 2인 이상 함께 찍는 경우: 주 인물의 22% 이상 크기이면서 하단부에 걸친 인물만 추가 허용
    for (let c = 1; c <= compCount; c++) {
      if (c !== mainComp && compTouchesLower[c] && compAreas[c] >= mainArea * 0.22) {
        keepComp[c] = 1;
      }
    }
  }

  // 2) 선택된 인물 영역 + 2px 머리카락/경계 프린지만 허용하고 나머지 배경은 완전 0 처리
  for (let y = 0; y < h; y++) {
    const rowOffset = y * w;
    for (let x = 0; x < w; x++) {
      const i = rowOffset + x;
      let insidePerson = keepComp[labels[i]] === 1;

      // 경계 1~2px 안티앨리어싱을 위해 인접 코어 픽셀 확인
      if (!insidePerson && bgProb[i] < 0.68) {
        if (
          (x > 0 && keepComp[labels[i - 1]] === 1) ||
          (x + 1 < w && keepComp[labels[i + 1]] === 1) ||
          (y > 0 && keepComp[labels[i - w]] === 1) ||
          (y + 1 < h && keepComp[labels[i + w]] === 1) ||
          (x > 1 && keepComp[labels[i - 2]] === 1) ||
          (x + 2 < w && keepComp[labels[i + 2]] === 1) ||
          (y > 1 && keepComp[labels[i - w * 2]] === 1) ||
          (y + 2 < h && keepComp[labels[i + w * 2]] === 1)
        ) {
          insidePerson = true;
        }
      }

      let targetAlpha = 0;
      if (insidePerson) {
        const personConf = 1 - bgProb[i];
        const isHair = hairProb !== null && hairProb[i] > 0.22;

        // 머리카락은 자연스럽게, 어깨/옷/벽 경계는 배경 잔상 없이 확실하게 컷
        const low = isHair ? 0.38 : 0.56;
        const high = isHair ? 0.72 : 0.82;

        if (personConf <= low) {
          targetAlpha = 0;
        } else if (personConf >= high) {
          targetAlpha = 1;
        } else {
          const t = (personConf - low) / (high - low);
          targetAlpha = t * t * (3 - 2 * t);
        }
      }

      // 3) 적응형 프레임 안정화 (정지 시 떨림 제거, 움직임 시 잔상 없이 즉시 추적)
      const prev = prevAlpha[i];
      const diff = Math.abs(targetAlpha - prev);
      const blend = diff < 0.24 ? 0.62 : 0.92;
      const smooth = prev + (targetAlpha - prev) * blend;
      prevAlpha[i] = smooth;

      // 극미세 반투명 잔상 완전 제거
      const finalAlpha = smooth < 0.05 ? 0 : smooth > 0.96 ? 1 : smooth;

      const pIdx = i * 4;
      outRgba[pIdx] = 255;
      outRgba[pIdx + 1] = 255;
      outRgba[pIdx + 2] = 255;
      outRgba[pIdx + 3] = Math.round(finalAlpha * 255);
    }
  }
}

export function useSegmentation({
  videoRef,
  canvasRef,
  isCameraReady,
  isActive,
  isMirrored,
  isSegmentationEnabled,
  backgroundPreset,
  customBgImage,
  memeFields,
  memeLayers,
}: UseSegmentationParams): UseSegmentationResult {
  const [segmentationStatus, setSegmentationStatus] = useState<SegmentationStatus>('idle');
  const [segmentationError, setSegmentationError] = useState<string | null>(null);

  const segmenterRef = useRef<ImageSegmenter | null>(null);
  const maskProcCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const personCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const prevAlphaRef = useRef<Float32Array | null>(null);
  const labelsRef = useRef<Int32Array | null>(null);
  const queueRef = useRef<Int32Array | null>(null);
  const maskImgDataRef = useRef<ImageData | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const lastTimestampRef = useRef<number>(0);

  const optionsRef = useRef({
    isMirrored,
    isSegmentationEnabled,
    backgroundPreset,
    customBgImage,
    memeFields,
    memeLayers,
  });

  useEffect(() => {
    optionsRef.current = {
      isMirrored,
      isSegmentationEnabled,
      backgroundPreset,
      customBgImage,
      memeFields,
      memeLayers,
    };
  }, [isMirrored, isSegmentationEnabled, backgroundPreset, customBgImage, memeFields, memeLayers]);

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

  /** 정제된 자동 알파 매트로 투명 인물 누끼 캔버스를 합성합니다. */
  const buildPersonCutout = useCallback(
    (
      video: HTMLVideoElement,
      refinedMask: HTMLCanvasElement,
      w: number,
      h: number,
      mirrored: boolean
    ): HTMLCanvasElement => {
      const maskCanvas = ensureAuxCanvas(maskCanvasRef, w, h);
      const maskCtx = maskCanvas.getContext('2d');
      if (maskCtx) {
        maskCtx.save();
        maskCtx.clearRect(0, 0, w, h);
        maskCtx.imageSmoothingEnabled = true;
        maskCtx.imageSmoothingQuality = 'high';
        // 미세 1px 안티앨리어싱으로 계단 현상만 부드럽게 정돈
        maskCtx.filter = 'blur(1px)';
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
        personCtx.drawImage(video, 0, 0, w, h);
        personCtx.restore();
      }

      return personCanvas;
    },
    [ensureAuxCanvas]
  );

  const renderPreviewFrame = useCallback(
    (video: HTMLVideoElement, refinedMask: HTMLCanvasElement | null, w: number, h: number) => {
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
        const personCanvas = buildPersonCutout(video, refinedMask, w, h, mirrored);
        ctx.drawImage(personCanvas, 0, 0, w, h);
        bgPreset.drawForegroundOverlay?.(ctx, w, h, { customImage: customImg, memeFields: fields });
        drawMemeLayers(ctx, w, h, layers, 'front');
      } else {
        ctx.save();
        if (mirrored) {
          ctx.translate(w, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(video, 0, 0, w, h);
        ctx.restore();
        drawMemeLayers(ctx, w, h, layers, 'front');
      }

      ctx.restore();
    },
    [buildPersonCutout, canvasRef]
  );

  // MediaPipe Tasks Vision 6-클래스 자동 정밀 누끼 모델 초기화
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
        const vision = await FilesetResolver.forVisionTasks(TASKS_WASM_DIR);
        if (cancelled) return;

        let segmenter: ImageSegmenter;
        try {
          segmenter = await ImageSegmenter.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: MULTICLASS_MODEL_URL,
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            outputCategoryMask: false,
            outputConfidenceMasks: true,
          });
        } catch {
          // GPU delegate 미지원 환경에서는 CPU로 자동 폴백
          segmenter = await ImageSegmenter.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: MULTICLASS_MODEL_URL,
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            outputCategoryMask: false,
            outputConfidenceMasks: true,
          });
        }

        if (cancelled) {
          segmenter.close();
          return;
        }

        segmenterRef.current = segmenter;
        setSegmentationStatus('ready');
      } catch (err) {
        if (!cancelled) {
          setSegmentationStatus('error');
          setSegmentationError(
            err instanceof Error
              ? `AI 누끼 모델 로드 실패: ${err.message}`
              : 'AI 누끼 모델을 불러오지 못했습니다. 원본 카메라 모드로 촬영할 수 있습니다.'
          );
        }
      }
    }

    void initSegmenter();

    return () => {
      cancelled = true;
    };
  }, [isActive, isCameraReady]);

  // 언마운트 시 정리
  useEffect(() => {
    return () => {
      if (segmenterRef.current) {
        segmenterRef.current.close();
        segmenterRef.current = null;
      }
    };
  }, []);

  // 실시간 프레임 처리 루프
  useEffect(() => {
    if (!isActive || !isCameraReady) return;

    let rafId = 0;
    let stopped = false;

    const tick = () => {
      if (stopped) return;
      const video = videoRef.current;

      if (video && video.readyState >= 2 && video.videoWidth > 0) {
        const w = video.videoWidth;
        const h = video.videoHeight;

        if (optionsRef.current.isSegmentationEnabled && segmenterRef.current) {
          const currentTime = video.currentTime;
          if (currentTime !== lastVideoTimeRef.current) {
            lastVideoTimeRef.current = currentTime;
            const ts = Math.max(lastTimestampRef.current + 1, Math.round(performance.now()));
            lastTimestampRef.current = ts;
            try {
              const result = segmenterRef.current.segmentForVideo(video, ts);
              const masks = result.confidenceMasks;
              if (masks && masks.length > 0) {
                const bgMask = masks[0];
                const hairMask = masks.length > 1 ? masks[1] : null;
                const mw = bgMask.width;
                const mh = bgMask.height;
                const total = mw * mh;

                const procCanvas = ensureAuxCanvas(maskProcCanvasRef, mw, mh);
                const procCtx = procCanvas.getContext('2d');

                if (procCtx) {
                  if (!prevAlphaRef.current || prevAlphaRef.current.length !== total) {
                    prevAlphaRef.current = new Float32Array(total);
                    labelsRef.current = new Int32Array(total);
                    queueRef.current = new Int32Array(total);
                    maskImgDataRef.current = procCtx.createImageData(mw, mh);
                  }

                  const bgData = bgMask.getAsFloat32Array();
                  const hairData = hairMask ? hairMask.getAsFloat32Array() : null;

                  buildAutoRefinedMask(
                    bgData,
                    hairData,
                    mw,
                    mh,
                    prevAlphaRef.current,
                    labelsRef.current!,
                    queueRef.current!,
                    maskImgDataRef.current!.data
                  );

                  procCtx.putImageData(maskImgDataRef.current!, 0, 0);
                }
              }
              result.close();
            } catch {
              // 프레임 단위 일시 오류는 직전 정제 마스크 유지
            }
          }
          renderPreviewFrame(video, maskProcCanvasRef.current, w, h);
        } else {
          renderPreviewFrame(video, null, w, h);
        }
      }

      if (!stopped) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      stopped = true;
      cancelAnimationFrame(rafId);
    };
  }, [ensureAuxCanvas, isActive, isCameraReady, renderPreviewFrame, videoRef]);

  /** 현재 웹캠 프레임에서 원본(raw)과 자동 정밀 투명 누끼(cutout)를 동시에 캡처합니다. */
  const captureCurrentFrame = useCallback((): CapturedFrameResult | null => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || video.videoWidth === 0) return null;

    const w = video.videoWidth;
    const h = video.videoHeight;
    const { isMirrored: mirrored } = optionsRef.current;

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
    if (maskProcCanvasRef.current) {
      const personCanvas = buildPersonCutout(video, maskProcCanvasRef.current, w, h, mirrored);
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
