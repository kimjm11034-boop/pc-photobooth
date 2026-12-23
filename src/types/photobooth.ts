export type AppMode = 'capture' | 'editor';

export type CutCount = 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type CountdownSeconds = 0 | 3 | 5;

export type BackgroundCategory = 'solid' | 'place' | 'meme' | 'custom';

export type PasteTargetMode = 'background' | 'sticker';

export type MemeTextStyle = 'outline' | 'subtitle' | 'badge' | 'bubble';

export type LayerPlacement = 'front' | 'behind';

export interface MemeTextLayer {
  id: string;
  kind: 'text';
  text: string;
  /** 0 ~ 1 정규화 위치 */
  x: number;
  y: number;
  /** 캔버스 높이 대비 % (4 ~ 16) */
  fontSize: number;
  color: string;
  style: MemeTextStyle;
  placement: LayerPlacement;
}

export interface MemeImageLayer {
  id: string;
  kind: 'image';
  name: string;
  url: string;
  image: HTMLImageElement;
  /** 0 ~ 1 정규화 위치 */
  x: number;
  y: number;
  /** 캔버스 너비 대비 비율 (0.1 ~ 0.9) */
  scale: number;
  /** 회전 각도 (-180 ~ 180) */
  rotation: number;
  placement: LayerPlacement;
}

export type MemeOverlayLayer = MemeTextLayer | MemeImageLayer;

export interface CustomMemeTemplate {
  id: string;
  name: string;
  baseBackgroundId: string;
  customBgId: string | null;
  memeFields: Record<string, string>;
  layers: MemeOverlayLayer[];
}

export interface TemplateTextZone {
  key: string;
  label: string;
  defaultValue: string;
  placeholder?: string;
  maxLength?: number;
  /** 캔버스 기준 정규화 클릭 영역 (0 ~ 1) */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BackgroundDrawOptions {
  customImage?: HTMLImageElement | null;
  memeFields?: Record<string, string>;
}

export interface BackgroundPreset {
  id: string;
  name: string;
  category: BackgroundCategory;
  badge?: string;
  previewCss: string;
  /** public/backgrounds/ 내부 실사 사진 파일명 (있을 경우 썸네일 및 배경에 실사 사진 사용) */
  photoFile?: string;
  /** 짤 템플릿 내부의 클릭·수정 가능한 문구/칸 영역 목록 */
  editableZones?: TemplateTextZone[];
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

export interface CustomBackgroundItem {
  id: string;
  name: string;
  url: string;
  image: HTMLImageElement;
}

export interface LayoutSlot {
  /** 사진 영역 내부에서의 정규화 좌표 (0 ~ 1) */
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
  canvasWidth: number;
  canvasHeight: number;
  paddingTop: number;
  paddingX: number;
  footerHeight: number;
  gap: number;
  borderRadius: number;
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

export interface CutStyleConfig {
  backgroundId: string;
  customBgId: string | null;
  isSegmentationEnabled: boolean;
  memeFields: Record<string, string>;
  memeLayers: MemeOverlayLayer[];
}

export interface CapturedCut {
  id: string;
  rawDataUrl: string;
  cutoutDataUrl: string | null;
  capturedAt: number;
  /** 각 컷이 독립적으로 보유하는 배경·짤·문구·스티커 스타일 */
  style: CutStyleConfig;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'error';
  message: string;
}
