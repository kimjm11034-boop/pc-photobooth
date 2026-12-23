import { drawImageCover } from '../presets/backgrounds';
import { computeSlotRects } from '../presets/layouts';
import type {
  BackgroundPreset,
  CapturedCut,
  FramePreset,
  LayoutPreset,
  MemeOverlayLayer,
} from '../types/photobooth';
import { drawMemeLayers } from './memeLayers';

const imageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadImageCached(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      imageCache.delete(src);
      reject(err);
    };
    img.src = src;
  });

  imageCache.set(src, promise);
  return promise;
}

export interface CompositeRenderParams {
  cuts: Array<CapturedCut | null>;
  layout: LayoutPreset;
  frame: FramePreset;
  background: BackgroundPreset;
  customBgImage: HTMLImageElement | null;
  isSegmentationEnabled: boolean;
  footerText: string;
  showDate: boolean;
  memeFields: Record<string, string>;
  memeLayers: MemeOverlayLayer[];
}

export function formatKoreanDate(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}.${mm}.${dd}`;
}

/** 다컷 포토부스 최종 캔버스를 고해상도로 합성합니다. */
export async function renderCompositeCanvas(
  canvas: HTMLCanvasElement,
  params: CompositeRenderParams
): Promise<void> {
  const {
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
  } = params;

  const { canvasWidth: w, canvasHeight: h, borderRadius, footerHeight } = layout;

  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 필요한 컷 이미지 병렬 프리로드
  const rects = computeSlotRects(layout);
  const loadedImages = await Promise.all(
    rects.map(async (_, idx) => {
      const cut = cuts[idx];
      if (!cut) return null;

      const useCutout = isSegmentationEnabled && Boolean(cut.cutoutDataUrl);
      const src = useCutout && cut.cutoutDataUrl ? cut.cutoutDataUrl : cut.rawDataUrl;
      try {
        const img = await loadImageCached(src);
        return { img, useCutout };
      } catch {
        return null;
      }
    })
  );

  // 1. 프레임 배경 그리기
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  frame.drawFrameBackground(ctx, w, h, layout);
  ctx.restore();

  // 2. 각 사진 슬롯 합성
  rects.forEach((rect, idx) => {
    const entry = loadedImages[idx];

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, borderRadius);
    ctx.clip();

    if (entry) {
      if (entry.useCutout) {
        // 슬롯 내부 좌표계로 이동 후 배경 + 뒤 레이어 + 누끼 + 전경 밈 + 앞 레이어 순서로 합성
        ctx.save();
        ctx.translate(rect.x, rect.y);
        background.drawBackground(ctx, rect.w, rect.h, {
          customImage: customBgImage,
          memeFields,
        });
        drawMemeLayers(ctx, rect.w, rect.h, memeLayers, 'behind');
        drawImageCover(ctx, entry.img, 0, 0, rect.w, rect.h);
        background.drawForegroundOverlay?.(ctx, rect.w, rect.h, {
          customImage: customBgImage,
          memeFields,
        });
        drawMemeLayers(ctx, rect.w, rect.h, memeLayers, 'front');
        ctx.restore();
      } else {
        drawImageCover(ctx, entry.img, rect.x, rect.y, rect.w, rect.h);
        ctx.save();
        ctx.translate(rect.x, rect.y);
        drawMemeLayers(ctx, rect.w, rect.h, memeLayers, 'front');
        ctx.restore();
      }
    } else {
      // 빈 슬롯 플레이스홀더
      ctx.fillStyle = 'rgba(113, 113, 122, 0.2)';
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.fillStyle = 'rgba(161, 161, 170, 0.7)';
      ctx.font = '700 42px Pretendard, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`CUT ${idx + 1}`, rect.x + rect.w / 2, rect.y + rect.h / 2);
    }

    ctx.restore();

    // 슬롯 테두리 스트로크
    if (frame.slotStrokeColor && frame.slotStrokeWidth) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.w, rect.h, borderRadius);
      ctx.strokeStyle = frame.slotStrokeColor;
      ctx.lineWidth = frame.slotStrokeWidth;
      ctx.stroke();
      ctx.restore();
    }
  });

  // 3. 프레임 장식 오버레이
  ctx.save();
  frame.drawFrameOverlay?.(ctx, w, h, layout);
  ctx.restore();

  // 4. 하단 커스텀 문구 & 날짜
  const footerTop = h - footerHeight;
  const centerX = w / 2;
  const trimmedText = footerText.trim();
  const dateStr = showDate ? formatKoreanDate() : '';

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (trimmedText && dateStr) {
    const mainFontSize = trimmedText.length > 22 ? 36 : trimmedText.length > 14 ? 44 : 52;
    ctx.fillStyle = frame.textColor;
    ctx.font = `800 ${mainFontSize}px ${frame.fontFamily}`;
    ctx.fillText(trimmedText, centerX, footerTop + footerHeight * 0.42, w - layout.paddingX * 2);

    ctx.fillStyle = frame.subTextColor;
    ctx.font = `600 28px ${frame.fontFamily}`;
    ctx.fillText(dateStr, centerX, footerTop + footerHeight * 0.74);
  } else if (trimmedText) {
    const mainFontSize = trimmedText.length > 22 ? 38 : trimmedText.length > 14 ? 48 : 56;
    ctx.fillStyle = frame.textColor;
    ctx.font = `800 ${mainFontSize}px ${frame.fontFamily}`;
    ctx.fillText(trimmedText, centerX, footerTop + footerHeight * 0.54, w - layout.paddingX * 2);
  } else if (dateStr) {
    ctx.fillStyle = frame.textColor;
    ctx.font = `700 34px ${frame.fontFamily}`;
    ctx.fillText(dateStr, centerX, footerTop + footerHeight * 0.46);

    ctx.fillStyle = frame.subTextColor;
    ctx.font = `600 22px ${frame.fontFamily}`;
    ctx.fillText('NUKKI PHOTOBOOTH', centerX, footerTop + footerHeight * 0.74);
  } else {
    ctx.fillStyle = frame.subTextColor;
    ctx.font = `700 26px ${frame.fontFamily}`;
    ctx.fillText('NUKKI PHOTOBOOTH', centerX, footerTop + footerHeight * 0.54);
  }

  ctx.restore();
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('PNG 이미지 변환에 실패했습니다.'));
        }
      },
      'image/png',
      1.0
    );
  });
}

/** 고해상도 PNG 파일 즉시 다운로드 */
export async function downloadCanvasAsPng(canvas: HTMLCanvasElement, prefix = '누끼네컷'): Promise<void> {
  const blob = await canvasToPngBlob(canvas);
  const url = URL.createObjectURL(blob);

  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    '_',
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0'),
  ].join('');

  const link = document.createElement('a');
  link.href = url;
  link.download = `${prefix}_${stamp}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** PNG 이미지를 클립보드에 복사 (카카오톡·디스코드 바로 붙여넣기용) */
export async function copyCanvasToClipboard(canvas: HTMLCanvasElement): Promise<void> {
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    throw new Error('현재 브라우저에서는 이미지 클립보드 복사를 지원하지 않습니다. PNG 저장을 이용해 주세요.');
  }

  const blob = await canvasToPngBlob(canvas);
  await navigator.clipboard.write([
    new ClipboardItem({
      'image/png': blob,
    }),
  ]);
}
