import type { CutCount, LayoutPreset, LayoutSlot } from '../types/photobooth';

export interface ComputedSlotRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 정규화 슬롯 좌표와 여백/간격을 바탕으로 고해상도 캔버스 픽셀 좌표를 계산합니다. */
export function computeSlotRects(layout: LayoutPreset): ComputedSlotRect[] {
  const { canvasWidth, canvasHeight, paddingTop, paddingX, footerHeight, gap, slots } = layout;
  const innerW = canvasWidth - paddingX * 2 + gap;
  const innerH = canvasHeight - paddingTop - footerHeight + gap;
  const originX = paddingX - gap / 2;
  const originY = paddingTop - gap / 2;

  return slots.map((slot) => ({
    x: Math.round(originX + slot.x * innerW + gap / 2),
    y: Math.round(originY + slot.y * innerH + gap / 2),
    w: Math.round(slot.w * innerW - gap),
    h: Math.round(slot.h * innerH - gap),
  }));
}

function makeGridSlots(cols: number, rows: number): LayoutSlot[] {
  const slots: LayoutSlot[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      slots.push({
        x: c / cols,
        y: r / rows,
        w: 1 / cols,
        h: 1 / rows,
      });
    }
  }
  return slots;
}

export const AVAILABLE_CUT_COUNTS: CutCount[] = [2, 3, 4, 5, 6, 7, 8];

export const LAYOUT_PRESETS: LayoutPreset[] = [
  // ── 2장 ──────────────────────────────
  {
    id: '2-vertical',
    name: '세로 1×2',
    cutCount: 2,
    description: '2컷 클래식 세로 스트립',
    canvasWidth: 1200,
    canvasHeight: 1780,
    paddingTop: 72,
    paddingX: 72,
    footerHeight: 220,
    gap: 32,
    borderRadius: 18,
    slots: makeGridSlots(1, 2),
  },
  {
    id: '2-horizontal',
    name: '가로 2×1',
    cutCount: 2,
    description: '와이드 2컷 나란히 배치',
    canvasWidth: 1800,
    canvasHeight: 1200,
    paddingTop: 68,
    paddingX: 68,
    footerHeight: 196,
    gap: 32,
    borderRadius: 18,
    slots: makeGridSlots(2, 1),
  },

  // ── 3장 ──────────────────────────────
  {
    id: '3-vertical',
    name: '세로 1×3',
    cutCount: 3,
    description: '3컷 세로 포토 스트립',
    canvasWidth: 1200,
    canvasHeight: 2360,
    paddingTop: 72,
    paddingX: 72,
    footerHeight: 220,
    gap: 30,
    borderRadius: 16,
    slots: makeGridSlots(1, 3),
  },
  {
    id: '3-horizontal',
    name: '가로 3×1',
    cutCount: 3,
    description: '파노라마 3컷 가로형',
    canvasWidth: 2160,
    canvasHeight: 1200,
    paddingTop: 68,
    paddingX: 68,
    footerHeight: 196,
    gap: 28,
    borderRadius: 16,
    slots: makeGridSlots(3, 1),
  },
  {
    id: '3-hero',
    name: '1장 크게 + 2장 작게',
    cutCount: 3,
    description: '메인 컷 강조 포스터형',
    canvasWidth: 1440,
    canvasHeight: 1720,
    paddingTop: 72,
    paddingX: 72,
    footerHeight: 210,
    gap: 28,
    borderRadius: 18,
    slots: [
      { x: 0, y: 0, w: 1, h: 0.58 },
      { x: 0, y: 0.58, w: 0.5, h: 0.42 },
      { x: 0.5, y: 0.58, w: 0.5, h: 0.42 },
    ],
  },

  // ── 4장 ──────────────────────────────
  {
    id: '4-strip',
    name: '인생네컷 세로 (1×4)',
    cutCount: 4,
    description: '오리지널 세로 4컷 스트립',
    canvasWidth: 1200,
    canvasHeight: 2960,
    paddingTop: 72,
    paddingX: 72,
    footerHeight: 240,
    gap: 28,
    borderRadius: 16,
    slots: makeGridSlots(1, 4),
  },
  {
    id: '4-grid-rect',
    name: '2×2 격자 (직사각)',
    cutCount: 4,
    description: 'SNS 공유용 2×2 포토카드',
    canvasWidth: 1680,
    canvasHeight: 1480,
    paddingTop: 68,
    paddingX: 68,
    footerHeight: 200,
    gap: 28,
    borderRadius: 18,
    slots: makeGridSlots(2, 2),
  },
  {
    id: '4-grid-square',
    name: '2×2 격자 (정사각)',
    cutCount: 4,
    description: '정사각 슬롯 2×2 밸런스형',
    canvasWidth: 1440,
    canvasHeight: 1640,
    paddingTop: 68,
    paddingX: 68,
    footerHeight: 210,
    gap: 28,
    borderRadius: 18,
    slots: makeGridSlots(2, 2),
  },
  {
    id: '4-horizontal',
    name: '가로 4×1',
    cutCount: 4,
    description: '시네마틱 4컷 가로 스트립',
    canvasWidth: 2480,
    canvasHeight: 1200,
    paddingTop: 68,
    paddingX: 68,
    footerHeight: 196,
    gap: 26,
    borderRadius: 16,
    slots: makeGridSlots(4, 1),
  },

  // ── 5장 ──────────────────────────────
  {
    id: '5-hero-grid',
    name: '1장 크게 + 2×2',
    cutCount: 5,
    description: '상단 메인 컷 + 하단 4컷',
    canvasWidth: 1440,
    canvasHeight: 1980,
    paddingTop: 68,
    paddingX: 68,
    footerHeight: 210,
    gap: 26,
    borderRadius: 16,
    slots: [
      { x: 0, y: 0, w: 1, h: 0.42 },
      { x: 0, y: 0.42, w: 0.5, h: 0.29 },
      { x: 0.5, y: 0.42, w: 0.5, h: 0.29 },
      { x: 0, y: 0.71, w: 0.5, h: 0.29 },
      { x: 0.5, y: 0.71, w: 0.5, h: 0.29 },
    ],
  },
  {
    id: '5-two-three',
    name: '상단 2장 + 하단 3장',
    cutCount: 5,
    description: '와이드 5컷 콜라주',
    canvasWidth: 1800,
    canvasHeight: 1440,
    paddingTop: 68,
    paddingX: 68,
    footerHeight: 200,
    gap: 26,
    borderRadius: 16,
    slots: [
      { x: 0, y: 0, w: 0.5, h: 0.54 },
      { x: 0.5, y: 0, w: 0.5, h: 0.54 },
      { x: 0, y: 0.54, w: 1 / 3, h: 0.46 },
      { x: 1 / 3, y: 0.54, w: 1 / 3, h: 0.46 },
      { x: 2 / 3, y: 0.54, w: 1 / 3, h: 0.46 },
    ],
  },

  // ── 6장 ──────────────────────────────
  {
    id: '6-vertical',
    name: '2×3 세로형',
    cutCount: 6,
    description: '알찬 6컷 세로 포토시트',
    canvasWidth: 1440,
    canvasHeight: 1960,
    paddingTop: 68,
    paddingX: 68,
    footerHeight: 210,
    gap: 26,
    borderRadius: 16,
    slots: makeGridSlots(2, 3),
  },
  {
    id: '6-horizontal',
    name: '3×2 가로형',
    cutCount: 6,
    description: '가로형 6컷 와이드 보드',
    canvasWidth: 1960,
    canvasHeight: 1380,
    paddingTop: 68,
    paddingX: 68,
    footerHeight: 200,
    gap: 26,
    borderRadius: 16,
    slots: makeGridSlots(3, 2),
  },

  // ── 7장 ──────────────────────────────
  {
    id: '7-hero',
    name: '1장 크게 + 3×2',
    cutCount: 7,
    description: '메인 컷 + 6컷 미니 갤러리',
    canvasWidth: 1680,
    canvasHeight: 1900,
    paddingTop: 68,
    paddingX: 68,
    footerHeight: 200,
    gap: 24,
    borderRadius: 16,
    slots: [
      { x: 0, y: 0, w: 1, h: 0.42 },
      { x: 0, y: 0.42, w: 1 / 3, h: 0.29 },
      { x: 1 / 3, y: 0.42, w: 1 / 3, h: 0.29 },
      { x: 2 / 3, y: 0.42, w: 1 / 3, h: 0.29 },
      { x: 0, y: 0.71, w: 1 / 3, h: 0.29 },
      { x: 1 / 3, y: 0.71, w: 1 / 3, h: 0.29 },
      { x: 2 / 3, y: 0.71, w: 1 / 3, h: 0.29 },
    ],
  },

  // ── 8장 ──────────────────────────────
  {
    id: '8-vertical',
    name: '2×4 세로형',
    cutCount: 8,
    description: '풍성한 8컷 세로 풀시트',
    canvasWidth: 1440,
    canvasHeight: 2460,
    paddingTop: 68,
    paddingX: 68,
    footerHeight: 220,
    gap: 24,
    borderRadius: 14,
    slots: makeGridSlots(2, 4),
  },
  {
    id: '8-horizontal',
    name: '4×2 가로형',
    cutCount: 8,
    description: '가로형 8컷 포토콜라주',
    canvasWidth: 2240,
    canvasHeight: 1320,
    paddingTop: 64,
    paddingX: 64,
    footerHeight: 190,
    gap: 24,
    borderRadius: 14,
    slots: makeGridSlots(4, 2),
  },
];

export function getLayoutsByCutCount(cutCount: CutCount): LayoutPreset[] {
  return LAYOUT_PRESETS.filter((layout) => layout.cutCount === cutCount);
}

export function getLayoutPreset(id: string): LayoutPreset {
  return LAYOUT_PRESETS.find((layout) => layout.id === id) ?? LAYOUT_PRESETS[5]; // 4-strip 기본
}
