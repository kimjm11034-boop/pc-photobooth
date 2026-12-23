export type AppMode = 'capture' | 'editor';

export type CutCount = 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type CountdownSeconds = 0 | 3 | 5;

export type BackgroundCategory = 'solid' | 'gradient' | 'meme' | 'custom';

export interface BackgroundDrawOptions {
  customImage?: HTMLImageElement | null;
  memeText?: string;
}

export interface BackgroundPreset {
  id: string;
  name: string;
  category: BackgroundCategory;
  badge?: string;
  previewCss: string;
  /** 인물 뒤에 그려지는 배경 */
  drawBackground: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    options?: BackgroundDrawOptions
  ) => void;
  /** 인물 위에 얹혀지는 밈 오버레이 (속보 자막, 집중선, 윈도우98 창 등) */
  drawForegroundOverlay?: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    options?: BackgroundDrawOptions
  ) => void;
}

export interface LayoutSlot {
  /** 전체 출력 캔버스 기준 정규화 좌표 (0 ~ 1) 또는 픽셀 계산용 상대 좌표 */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LayoutPreset {
  id: string;
  name: string;
  cutCount: CutCount;
  description: string;
  /** 고해상도 출력 기준 캔버스 크기 (px, 최소 1200px 이상 기준) */
  canvasWidth: number;
  canvasHeight: number;
  /** 상단 여백, 좌우 여백, 하단 텍스트 영역 높이 (px) */
  paddingTop: number;
  paddingX: number;
  footerHeight: number;
  gap: number;
  borderRadius: number;
  /** 사진 영역 내부에서의 슬롯 비율 배치 (0 ~ 1) */
  slots: LayoutSlot[];
}

export type FrameCategory = 'classic' | 'pattern' | 'retro';

export interface FramePreset {
  id: string;
  name: string;
  category: FrameCategory;
  previewCss: string;
  textColor: string;
  subTextColor: string;
  fontFamily: string;
  slotStrokeColor?: string;
  slotStrokeWidth?: number;
  drawFrameBackground: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    layout: LayoutPreset
  ) => void;
  drawFrameOverlay?: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    layout: LayoutPreset
  ) => void;
}

export interface CapturedCut {
  id: string;
  /** 좌우반전까지 반영된 원본 카메라 프레임 DataURL */
  rawDataUrl: string;
  /** MediaPipe 누끼 마스크 + 페더링이 적용된 투명 PNG DataURL */
  cutoutDataUrl: string | null;
  /** 촬영 시각 */
  capturedAt: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'error';
  message: string;
}
