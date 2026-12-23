import type { LayerPlacement, MemeOverlayLayer } from '../types/photobooth';

/**
 * 사용자가 짤 템플릿 편집기에서 추가/수정한 텍스트·이미지 레이어를
 * 실시간 웹캠 프리뷰 및 최종 고해상도 캔버스에 동일하게 렌더링합니다.
 */
export function drawMemeLayers(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layers: MemeOverlayLayer[],
  placement: LayerPlacement
) {
  for (const layer of layers) {
    if (layer.placement !== placement) continue;

    if (layer.kind === 'image') {
      const img = layer.image;
      if (!img.complete || img.naturalWidth === 0) continue;

      const drawW = width * layer.scale;
      const aspect = img.naturalHeight / img.naturalWidth;
      const drawH = drawW * aspect;
      const cx = width * layer.x;
      const cy = height * layer.y;

      ctx.save();
      ctx.translate(cx, cy);
      if (layer.rotation !== 0) {
        ctx.rotate((layer.rotation * Math.PI) / 180);
      }
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
      continue;
    }

    // 텍스트 레이어
    const content = layer.text.trim();
    if (!content) continue;

    const cx = width * layer.x;
    const cy = height * layer.y;
    const pxSize = Math.max(16, Math.round((height * layer.fontSize) / 100));

    ctx.save();
    ctx.font = `900 ${pxSize}px "Pretendard Variable", Pretendard, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const maxW = width * 0.88;
    const metrics = ctx.measureText(content);
    const textW = Math.min(metrics.width, maxW);
    const padX = Math.round(pxSize * 0.55);
    const padY = Math.round(pxSize * 0.34);

    if (layer.style === 'subtitle') {
      ctx.fillStyle = 'rgba(9, 9, 11, 0.78)';
      ctx.beginPath();
      ctx.roundRect(cx - textW / 2 - padX, cy - pxSize / 2 - padY, textW + padX * 2, pxSize + padY * 2, 12);
      ctx.fill();
      ctx.fillStyle = layer.color;
      ctx.fillText(content, cx, cy + 1, maxW);
    } else if (layer.style === 'badge') {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(cx - textW / 2 - padX, cy - pxSize / 2 - padY, textW + padX * 2, pxSize + padY * 2, 8);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, pxSize * 0.06);
      ctx.stroke();
      ctx.fillStyle = layer.color;
      ctx.fillText(content, cx, cy + 1, maxW);
    } else if (layer.style === 'bubble') {
      const boxW = textW + padX * 2.2;
      const boxH = pxSize + padY * 2.2;
      const bx = cx - boxW / 2;
      const by = cy - boxH / 2;

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = Math.max(3, pxSize * 0.08);
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, boxH * 0.42);
      ctx.fill();
      ctx.stroke();

      // 말풍선 꼬리
      ctx.beginPath();
      ctx.moveTo(cx - 10, by + boxH - 2);
      ctx.lineTo(cx, by + boxH + Math.round(pxSize * 0.42));
      ctx.lineTo(cx + 12, by + boxH - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = layer.color === '#ffffff' ? '#18181b' : layer.color;
      ctx.fillText(content, cx, cy + 1, maxW);
    } else {
      // 클래식 밈 외곽선 (굵은 검은 테두리 + 컬러 글씨)
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(5, Math.round(pxSize * 0.2));
      ctx.strokeStyle = '#09090b';
      ctx.strokeText(content, cx, cy, maxW);
      ctx.fillStyle = layer.color;
      ctx.fillText(content, cx, cy, maxW);
    }

    ctx.restore();
  }
}
