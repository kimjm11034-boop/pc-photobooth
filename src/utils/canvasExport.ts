import { drawImageCover, getBackgroundPreset, preloadBackgroundAssets } from '../presets/backgrounds';
import { computeSlotRects } from '../presets/layouts';
import type {
  CapturedCut,
  CustomBackgroundItem,
  FramePreset,
  LayoutPreset,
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
  customBgItems: CustomBackgroundItem[];
  footerText: string;
  showDate: boolean;
}

export function formatKoreanDate(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}.${mm}.${dd}`;
}

/** 다컷 포토부스 최종 캔버스를 각 컷의 독립 스타일(배경·짤·문구·스티커)에 맞춰 고해상도로 합성합니다. */
export async function renderCompositeCanvas(
  canvas: HTMLCanvasElement,
  params: CompositeRenderParams
): Promise<void> {
  const { cuts, layout, frame, customBgItems, footerText, showDate } = params;
  const { canvasWidth: w, canvasHeight: h, borderRadius, footerHeight } = layout;

  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const rects = computeSlotRects(layout);
  const loadedImages = await Promise.all(
    rects.map(async (_, idx) => {
      const cut = cuts[idx];
      if (!cut) return null;

      const cutBg = getBackgroundPreset(cut.style.backgroundId);
      await preloadBackgroundAssets(cutBg);

      const useCutout = cut.style.isSegmentationEnabled && Boolean(cut.cutoutDataUrl);
      const src = useCutout && cut.cutoutDataUrl ? cut.cutoutDataUrl : cut.rawDataUrl;
      try {
        const img = await loadImageCached(src);
        return { img, useCutout, cut };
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

  // 2. 각 사진 슬롯별 독립 스타일 합성
  rects.forEach((rect, idx) => {
    const entry = loadedImages[idx];

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, borderRadius);
    ctx.clip();

    if (entry) {
      const { style } = entry.cut;
      const cutBg = getBackgroundPreset(style.backgroundId);
      const cutCustomImg =
        customBgItems.find((item) => item.id === style.customBgId)?.image ??
        customBgItems[0]?.image ??
        null;

      if (entry.useCutout) {
        ctx.save();
        ctx.translate(rect.x, rect.y);
        cutBg.drawBackground(ctx, rect.w, rect.h, {
          customImage: cutCustomImg,
          memeFields: style.memeFields,
        });
        drawMemeLayers(ctx, rect.w, rect.h, style.memeLayers, 'behind');
        drawImageCover(ctx, entry.img, 0, 0, rect.w, rect.h);
        cutBg.drawForegroundOverlay?.(ctx, rect.w, rect.h, {
          customImage: cutCustomImg,
          memeFields: style.memeFields,
        });
        drawMemeLayers(ctx, rect.w, rect.h, style.memeLayers, 'front');
        ctx.restore();
      } else {
        drawImageCover(ctx, entry.img, rect.x, rect.y, rect.w, rect.h);
        ctx.save();
        ctx.translate(rect.x, rect.y);
        drawMemeLayers(ctx, rect.w, rect.h, style.memeLayers, 'front');
        ctx.restore();
      }
    } else {
      ctx.fillStyle = 'rgba(113, 113, 122, 0.2)';
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.fillStyle = 'rgba(161, 161, 170, 0.7)';
      ctx.font = '700 42px Pretendard, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`CUT ${idx + 1}`, rect.x + rect.w / 2, rect.y + rect.h / 2);
    }

    ctx.restore();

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
