import type { BackgroundDrawOptions, BackgroundPreset, TemplateTextZone } from '../types/photobooth';

const BG_PHOTO_BASE = `${import.meta.env.BASE_URL}backgrounds/`;

const presetPhotoCache = new Map<string, HTMLImageElement>();
const presetPhotoPromises = new Map<string, Promise<HTMLImageElement | null>>();

export function getPresetPhotoUrl(photoFile: string): string {
  return `${BG_PHOTO_BASE}${photoFile}`;
}

/** 프리셋 실사 이미지를 비동기로 로드해 캐시에 보관합니다. */
export function ensurePresetPhoto(photoFile: string): Promise<HTMLImageElement | null> {
  const existing = presetPhotoPromises.get(photoFile);
  if (existing) return existing;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    img.onload = () => {
      presetPhotoCache.set(photoFile, img);
      resolve(img);
    };
    img.onerror = () => {
      presetPhotoPromises.delete(photoFile);
      resolve(null);
    };
  });

  img.src = getPresetPhotoUrl(photoFile);
  presetPhotoPromises.set(photoFile, promise);
  return promise;
}

/** 실시간 렌더링 루프에서 캐시된 실사 이미지를 즉시 가져옵니다(없으면 로드 트리거). */
function getLoadedPresetPhoto(photoFile: string): HTMLImageElement | null {
  const cached = presetPhotoCache.get(photoFile);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }
  void ensurePresetPhoto(photoFile);
  return null;
}

/** 이미지를 캔버스에 cover(비율 유지 채우기) 방식으로 그립니다. */
export function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const sw = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
  const sh = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
  if (!sw || !sh) return;

  const srcRatio = sw / sh;
  const dstRatio = dw / dh;

  let sx = 0;
  let sy = 0;
  let cropW = sw;
  let cropH = sh;

  if (srcRatio > dstRatio) {
    cropW = sh * dstRatio;
    sx = (sw - cropW) / 2;
  } else {
    cropH = sw / dstRatio;
    sy = (sh - cropH) / 2;
  }

  ctx.drawImage(img, sx, sy, cropW, cropH, dx, dy, dw, dh);
}

/** 실사 사진을 cover 방식으로 그리고, 필요 시 미세한 아웃포커싱/틴트를 적용합니다. */
function drawRealPhotoBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  photoFile: string,
  fallbackColor: string,
  opts?: { blurPx?: number; tintOverlay?: string }
) {
  const img = getLoadedPresetPhoto(photoFile);
  if (img) {
    ctx.save();
    if (opts?.blurPx && opts.blurPx > 0) {
      ctx.filter = `blur(${opts.blurPx}px)`;
      // 블러로 인한 가장자리 투명 여백 방지용 소폭 확대
      const pad = opts.blurPx * 3;
      drawImageCover(ctx, img, -pad, -pad, w + pad * 2, h + pad * 2);
    } else {
      drawImageCover(ctx, img, 0, 0, w, h);
    }
    ctx.restore();
  } else {
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(0, 0, w, h);
  }

  if (opts?.tintOverlay) {
    ctx.save();
    ctx.fillStyle = opts.tintOverlay;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

function drawStudioSolid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  centerColor: string,
  edgeColor: string
) {
  const grad = ctx.createRadialGradient(
    w * 0.5,
    h * 0.42,
    Math.min(w, h) * 0.08,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.78
  );
  grad.addColorStop(0, centerColor);
  grad.addColorStop(1, edgeColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

/** 상단 위치/상황 배지 헬퍼 */
function drawTopPillBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  bg: string,
  fg: string,
  border?: string
) {
  if (!text.trim()) return;
  ctx.save();
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h * 0.48);
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = fg;
  ctx.font = `800 ${Math.round(h * 0.46)}px Pretendard, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1, w - 18);
  ctx.restore();
}

export function getZoneValue(
  presetId: string,
  key: string,
  fallback: string,
  options?: BackgroundDrawOptions
): string {
  const fullKey = `${presetId}.${key}`;
  const val = options?.memeFields?.[fullKey];
  if (val === undefined) return fallback;
  return val;
}

export function getPresetZoneValue(
  preset: BackgroundPreset,
  zone: TemplateTextZone,
  memeFields: Record<string, string>
): string {
  const fullKey = `${preset.id}.${zone.key}`;
  return memeFields[fullKey] !== undefined ? memeFields[fullKey] : zone.defaultValue;
}

/** 최종 고해상도 캔버스 내보내기 전 해당 프리셋에 필요한 모든 실사 사진을 프리로드합니다. */
export async function preloadBackgroundAssets(preset: BackgroundPreset): Promise<void> {
  const tasks: Array<Promise<unknown>> = [];
  if (preset.photoFile) {
    tasks.push(ensurePresetPhoto(preset.photoFile));
  }
  if (preset.id === 'meme-this-is-fine') {
    tasks.push(ensurePresetPhoto('place-office.jpg'));
  }
  await Promise.all(tasks);
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  // ═══════════════════════════════════════════════════════
  // 1. 단색 스튜디오 (6종)
  // ═══════════════════════════════════════════════════════
  {
    id: 'solid-white',
    name: '스튜디오 화이트',
    category: 'solid',
    previewCss: 'radial-gradient(circle at 50% 40%, #ffffff, #e2e8f0)',
    drawBackground: (ctx, w, h) => drawStudioSolid(ctx, w, h, '#ffffff', '#e2e8f0'),
  },
  {
    id: 'solid-black',
    name: '스튜디오 블랙',
    category: 'solid',
    previewCss: 'radial-gradient(circle at 50% 40%, #27272a, #09090b)',
    drawBackground: (ctx, w, h) => drawStudioSolid(ctx, w, h, '#27272a', '#09090b'),
  },
  {
    id: 'solid-chromakey',
    name: '크로마키 그린',
    category: 'solid',
    previewCss: '#00b140',
    drawBackground: (ctx, w, h) => {
      ctx.fillStyle = '#00b140';
      ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'solid-pink',
    name: '파스텔 핑크',
    category: 'solid',
    previewCss: 'radial-gradient(circle at 50% 40%, #fdf2f8, #f9a8d4)',
    drawBackground: (ctx, w, h) => drawStudioSolid(ctx, w, h, '#fdf2f8', '#f9a8d4'),
  },
  {
    id: 'solid-blue',
    name: '스카이 블루',
    category: 'solid',
    previewCss: 'radial-gradient(circle at 50% 40%, #f0f9ff, #7dd3fc)',
    drawBackground: (ctx, w, h) => drawStudioSolid(ctx, w, h, '#f0f9ff', '#7dd3fc'),
  },
  {
    id: 'solid-butter',
    name: '크림 버터',
    category: 'solid',
    previewCss: 'radial-gradient(circle at 50% 40%, #fefce8, #fde047)',
    drawBackground: (ctx, w, h) => drawStudioSolid(ctx, w, h, '#fefce8', '#fde047'),
  },

  // ═══════════════════════════════════════════════════════
  // 2. 일상 · 장소 상황극 실사 (14종)
  // ═══════════════════════════════════════════════════════
  {
    id: 'place-pcbang',
    name: 'PC방 밤샘 게이머',
    category: 'place',
    badge: '피방',
    photoFile: 'place-pcbang.jpg',
    previewCss: '#111124',
    editableZones: [
      { key: 'seat', label: 'PC방 좌석 번호', defaultValue: '🎮 37번 좌석 · 이용 중', maxLength: 18, x: 0.03, y: 0.04, w: 0.28, h: 0.085 },
      { key: 'timer', label: '남은 시간 · 주문 팝업', defaultValue: '남은 시간 04:29 · 짜계치 주문완료', maxLength: 28, x: 0.61, y: 0.04, w: 0.36, h: 0.095 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'place-pcbang.jpg', '#111124'),
    drawForegroundOverlay: (ctx, w, h, options) => {
      const seat = getZoneValue('place-pcbang', 'seat', '🎮 37번 좌석 · 이용 중', options);
      const timer = getZoneValue('place-pcbang', 'timer', '남은 시간 04:29 · 짜계치 주문완료', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.28, h * 0.085, seat, 'rgba(15,23,42,0.84)', '#38bdf8', '#22d3ee');
      drawTopPillBadge(ctx, w * 0.61, h * 0.04, w * 0.36, h * 0.095, timer, 'rgba(24,24,27,0.88)', '#fde047', '#a855f7');
    },
  },
  {
    id: 'place-library',
    name: '도서관 열공 중',
    category: 'place',
    badge: '도서관',
    photoFile: 'place-library.jpg',
    previewCss: '#451a03',
    editableZones: [
      { key: 'sign', label: '열람실 표지판', defaultValue: '🤫 정숙 · 제1열람실', maxLength: 18, x: 0.03, y: 0.04, w: 0.27, h: 0.08 },
      { key: 'studyTime', label: '하단 순공 타이머', defaultValue: '🔥 순공 시간 06:42:18 · 시험기간', maxLength: 30, x: 0.22, y: 0.85, w: 0.56, h: 0.1 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'place-library.jpg', '#2c1810', { blurPx: 1.5 }),
    drawForegroundOverlay: (ctx, w, h, options) => {
      const sign = getZoneValue('place-library', 'sign', '🤫 정숙 · 제1열람실', options);
      const study = getZoneValue('place-library', 'studyTime', '🔥 순공 시간 06:42:18 · 시험기간', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.27, h * 0.08, sign, 'rgba(254,252,232,0.92)', '#451a03', '#d97706');
      drawTopPillBadge(ctx, w * 0.22, h * 0.85, w * 0.56, h * 0.1, study, 'rgba(15,23,42,0.86)', '#fef08a', '#f59e0b');
    },
  },
  {
    id: 'place-office',
    name: '회사 사무실 (근무중)',
    category: 'place',
    badge: '회사',
    photoFile: 'place-office.jpg',
    previewCss: '#cbd5e1',
    editableZones: [
      { key: 'clock', label: '근무 시간 · 상태', defaultValue: '🏢 AM 11:20 · 열심히 일하는 중', maxLength: 26, x: 0.03, y: 0.04, w: 0.36, h: 0.085 },
      { key: 'memo', label: '오피스 상태 메모', defaultValue: '오늘 칼퇴 가능?!', maxLength: 18, x: 0.74, y: 0.04, w: 0.23, h: 0.085 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'place-office.jpg', '#e2e8f0'),
    drawForegroundOverlay: (ctx, w, h, options) => {
      const clock = getZoneValue('place-office', 'clock', '🏢 AM 11:20 · 열심히 일하는 중', options);
      const memo = getZoneValue('place-office', 'memo', '오늘 칼퇴 가능?!', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.36, h * 0.085, clock, 'rgba(15,23,42,0.84)', '#ffffff');
      drawTopPillBadge(ctx, w * 0.74, h * 0.04, w * 0.23, h * 0.085, memo, 'rgba(254,240,138,0.95)', '#713f12', '#eab308');
    },
  },
  {
    id: 'place-meeting',
    name: '긴급 회의실 발표',
    category: 'place',
    badge: '회의실',
    photoFile: 'place-meeting.jpg',
    previewCss: '#e2e8f0',
    editableZones: [
      { key: 'pptTitle', label: '회의 주제 배너', defaultValue: '📊 2026 Q4 긴급 실적 보고', maxLength: 24, x: 0.03, y: 0.04, w: 0.38, h: 0.085 },
      { key: 'zoomBar', label: '하단 회의 상태바', defaultValue: '🎙️ 발표 진행 중 · 팀장님 집중 시청 중', maxLength: 30, x: 0.2, y: 0.87, w: 0.6, h: 0.09 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'place-meeting.jpg', '#e2e8f0'),
    drawForegroundOverlay: (ctx, w, h, options) => {
      const pptTitle = getZoneValue('place-meeting', 'pptTitle', '📊 2026 Q4 긴급 실적 보고', options);
      const zoomBar = getZoneValue('place-meeting', 'zoomBar', '🎙️ 발표 진행 중 · 팀장님 집중 시청 중', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.38, h * 0.085, pptTitle, 'rgba(30,58,138,0.9)', '#ffffff', '#60a5fa');
      drawTopPillBadge(ctx, w * 0.2, h * 0.87, w * 0.6, h * 0.09, zoomBar, 'rgba(15,23,42,0.88)', '#ffffff', '#38bdf8');
    },
  },
  {
    id: 'place-beach',
    name: '에메랄드 해변 여행',
    category: 'place',
    badge: '여행',
    photoFile: 'place-beach.jpg',
    previewCss: '#14b8a6',
    editableZones: [
      { key: 'location', label: '여행지 위치 태그', defaultValue: '🏝️ 제주 협재 · 휴가 즐기는 중', maxLength: 24, x: 0.03, y: 0.04, w: 0.35, h: 0.085 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'place-beach.jpg', '#0284c7'),
    drawForegroundOverlay: (ctx, w, h, options) => {
      const loc = getZoneValue('place-beach', 'location', '🏝️ 제주 협재 · 휴가 즐기는 중', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.35, h * 0.085, loc, 'rgba(255,255,255,0.9)', '#0369a1', '#38bdf8');
    },
  },
  {
    id: 'place-airport',
    name: '해외여행 공항 출국장',
    category: 'place',
    badge: '여행',
    photoFile: 'place-airport.jpg',
    previewCss: '#1e3a8a',
    editableZones: [
      { key: 'flight', label: '출국 전광판 항공편', defaultValue: '✈️ ICN → TOKYO · BOARDING NOW', maxLength: 32, x: 0.14, y: 0.04, w: 0.72, h: 0.095 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'place-airport.jpg', '#1e3a8a'),
    drawForegroundOverlay: (ctx, w, h, options) => {
      const flight = getZoneValue('place-airport', 'flight', '✈️ ICN → TOKYO · BOARDING NOW', options);
      if (!flight.trim()) return;
      ctx.save();
      ctx.fillStyle = 'rgba(9, 9, 11, 0.86)';
      ctx.beginPath();
      ctx.roundRect(w * 0.14, h * 0.04, w * 0.72, h * 0.095, 10);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.font = `900 ${Math.round(h * 0.04)}px ui-monospace, Pretendard, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(flight, w * 0.5, h * 0.088, w * 0.68);
      ctx.restore();
    },
  },
  {
    id: 'place-gym',
    name: '헬스장 오운완',
    category: 'place',
    badge: '운동',
    photoFile: 'place-gym.jpg',
    previewCss: '#18181b',
    editableZones: [
      { key: 'record', label: '오운완 운동 기록', defaultValue: '🔥 오운완 인증 · 3대 500 도전 중', maxLength: 28, x: 0.22, y: 0.85, w: 0.56, h: 0.095 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'place-gym.jpg', '#141418', { blurPx: 1 }),
    drawForegroundOverlay: (ctx, w, h, options) => {
      const rec = getZoneValue('place-gym', 'record', '🔥 오운완 인증 · 3대 500 도전 중', options);
      drawTopPillBadge(ctx, w * 0.22, h * 0.85, w * 0.56, h * 0.095, rec, 'rgba(9,9,11,0.86)', '#bef264', '#84cc16');
    },
  },
  {
    id: 'place-city-night',
    name: '도심 네온 밤거리',
    category: 'place',
    badge: '밤거리',
    photoFile: 'place-city-night.jpg',
    previewCss: '#13132b',
    editableZones: [
      { key: 'spot', label: '밤거리 위치 태그', defaultValue: '🌃 홍대 · 강남 불금 산책 중', maxLength: 24, x: 0.03, y: 0.04, w: 0.35, h: 0.085 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'place-city-night.jpg', '#090916'),
    drawForegroundOverlay: (ctx, w, h, options) => {
      const spot = getZoneValue('place-city-night', 'spot', '🌃 홍대 · 강남 불금 산책 중', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.35, h * 0.085, spot, 'rgba(9,9,11,0.84)', '#f5d0fe', '#ec4899');
    },
  },
  {
    id: 'place-day-street',
    name: '햇살 낮 카페거리',
    category: 'place',
    badge: '낮거리',
    photoFile: 'place-day-street.jpg',
    previewCss: '#fef3c7',
    editableZones: [
      { key: 'cafe', label: '거리 · 카페 위치 태그', defaultValue: '☀️ 성수동 카페거리 · 외출 중', maxLength: 24, x: 0.03, y: 0.04, w: 0.36, h: 0.085 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'place-day-street.jpg', '#e0f2fe'),
    drawForegroundOverlay: (ctx, w, h, options) => {
      const cafe = getZoneValue('place-day-street', 'cafe', '☀️ 성수동 카페거리 · 외출 중', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.36, h * 0.085, cafe, 'rgba(255,255,255,0.92)', '#14532d', '#86efac');
    },
  },
  {
    id: 'place-rainy-street',
    name: '비 오는 밤 정류장',
    category: 'place',
    badge: '비오는밤',
    photoFile: 'place-rainy-street.jpg',
    previewCss: '#0f172a',
    editableZones: [
      { key: 'bus', label: '버스 도착 안내판', defaultValue: '🌧️ 곧 도착 · 집 가는 막차 대기 중', maxLength: 28, x: 0.56, y: 0.04, w: 0.41, h: 0.09 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'place-rainy-street.jpg', '#0f172a'),
    drawForegroundOverlay: (ctx, w, h, options) => {
      const bus = getZoneValue('place-rainy-street', 'bus', '🌧️ 곧 도착 · 집 가는 막차 대기 중', options);
      drawTopPillBadge(ctx, w * 0.56, h * 0.04, w * 0.41, h * 0.09, bus, 'rgba(15,23,42,0.88)', '#bae6fd', '#38bdf8');
    },
  },
  {
    id: 'place-karaoke',
    name: '노래방 열창 중',
    category: 'place',
    badge: '노래방',
    photoFile: 'place-karaoke.jpg',
    previewCss: '#581c87',
    editableZones: [
      { key: 'reserve', label: '노래방 예약 표시', defaultValue: '🎤 예약 03곡 · 100점 도전', maxLength: 22, x: 0.03, y: 0.04, w: 0.31, h: 0.085 },
      { key: 'lyrics', label: '노래방 가사 자막', defaultValue: '♪ 지금 이 순간~ 마법처럼 ♪', maxLength: 28, x: 0.08, y: 0.83, w: 0.84, h: 0.12 },
    ],
    drawBackground: (ctx, w, h) =>
      drawRealPhotoBackground(ctx, w, h, 'place-karaoke.jpg', '#3b0764', {
        blurPx: 1.5,
        tintOverlay: 'rgba(88, 28, 135, 0.25)',
      }),
    drawForegroundOverlay: (ctx, w, h, options) => {
      const res = getZoneValue('place-karaoke', 'reserve', '🎤 예약 03곡 · 100점 도전', options);
      const lyrics = getZoneValue('place-karaoke', 'lyrics', '♪ 지금 이 순간~ 마법처럼 ♪', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.31, h * 0.085, res, 'rgba(9,9,11,0.84)', '#fde047', '#ec4899');

      if (lyrics.trim()) {
        ctx.save();
        ctx.font = `900 ${Math.round(h * 0.072)}px Pretendard, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(6, Math.round(h * 0.015));
        ctx.strokeStyle = '#1d4ed8';
        ctx.strokeText(lyrics, w * 0.5, h * 0.89, w * 0.88);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(lyrics, w * 0.5, h * 0.89, w * 0.88);
        ctx.restore();
      }
    },
  },
  {
    id: 'place-subway',
    name: '지하철 출근길',
    category: 'place',
    badge: '지하철',
    photoFile: 'place-subway.jpg',
    previewCss: '#cbd5e1',
    editableZones: [
      { key: 'station', label: '지하철 역 안내 전광판', defaultValue: '🚇 2호선 · 이번 역은 강남역입니다', maxLength: 28, x: 0.16, y: 0.04, w: 0.68, h: 0.095 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'place-subway.jpg', '#cbd5e1'),
    drawForegroundOverlay: (ctx, w, h, options) => {
      const station = getZoneValue('place-subway', 'station', '🚇 2호선 · 이번 역은 강남역입니다', options);
      if (!station.trim()) return;
      ctx.save();
      ctx.fillStyle = 'rgba(9, 9, 11, 0.88)';
      ctx.beginPath();
      ctx.roundRect(w * 0.16, h * 0.04, w * 0.68, h * 0.095, 10);
      ctx.fill();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#4ade80';
      ctx.font = `900 ${Math.round(h * 0.04)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(station, w * 0.5, h * 0.088, w * 0.64);
      ctx.restore();
    },
  },
  {
    id: 'place-hotel',
    name: '호텔 호캉스 야경',
    category: 'place',
    badge: '호캉스',
    photoFile: 'place-hotel.jpg',
    previewCss: '#1e1b4b',
    editableZones: [
      { key: 'hotel', label: '호캉스 체크인 배지', defaultValue: '🥂 시티뷰 호캉스 · 체크인 완료', maxLength: 26, x: 0.03, y: 0.04, w: 0.37, h: 0.085 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'place-hotel.jpg', '#1e1b4b'),
    drawForegroundOverlay: (ctx, w, h, options) => {
      const hotel = getZoneValue('place-hotel', 'hotel', '🥂 시티뷰 호캉스 · 체크인 완료', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.37, h * 0.085, hotel, 'rgba(28,25,23,0.86)', '#fde68a', '#f59e0b');
    },
  },
  {
    id: 'place-camping',
    name: '캠핑장 불멍 밤하늘',
    category: 'place',
    badge: '캠핑',
    photoFile: 'place-camping.jpg',
    previewCss: '#0f172a',
    editableZones: [
      { key: 'camp', label: '캠핑 감성 문구', defaultValue: '⛺ 별 보며 불멍 힐링 중', maxLength: 24, x: 0.03, y: 0.04, w: 0.32, h: 0.085 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'place-camping.jpg', '#020617'),
    drawForegroundOverlay: (ctx, w, h, options) => {
      const camp = getZoneValue('place-camping', 'camp', '⛺ 별 보며 불멍 힐링 중', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.32, h * 0.085, camp, 'rgba(15,23,42,0.84)', '#fef08a', '#f97316');
    },
  },

  // ═══════════════════════════════════════════════════════
  // 3. 방송 · 임팩트 짤 실사 템플릿 (12종)
  // ═══════════════════════════════════════════════════════
  {
    id: 'meme-news',
    name: '긴급 뉴스 속보',
    category: 'meme',
    badge: '속보',
    photoFile: 'meme-news.jpg',
    previewCss: '#1e3a8a',
    editableZones: [
      { key: 'liveBadge', label: '생방송 배지', defaultValue: 'LIVE', maxLength: 10, x: 0.035, y: 0.04, w: 0.13, h: 0.085 },
      { key: 'channel', label: '방송사 로고', defaultValue: 'NBS 24', maxLength: 12, x: 0.815, y: 0.04, w: 0.15, h: 0.085 },
      { key: 'tag', label: '속보 태그', defaultValue: '속 보', maxLength: 6, x: 0.035, y: 0.775, w: 0.2, h: 0.115 },
      { key: 'headline', label: '속보 헤드라인', defaultValue: '오늘도 레전드 표정 경신… 전국 네티즌 들썩', maxLength: 30, x: 0.235, y: 0.775, w: 0.73, h: 0.115 },
      { key: 'ticker', label: '하단 한줄 티커', defaultValue: '● 긴급 속보  실시간 포토부스 현장 연결 중  ● 레전드 짤 탄생 예고', maxLength: 48, x: 0.035, y: 0.89, w: 0.93, h: 0.072 },
    ],
    drawBackground: (ctx, w, h) =>
      drawRealPhotoBackground(ctx, w, h, 'meme-news.jpg', '#0f172a', {
        blurPx: 1,
        tintOverlay: 'rgba(15, 35, 95, 0.14)',
      }),
    drawForegroundOverlay: (ctx, w, h, options) => {
      ctx.save();
      const padX = w * 0.035;
      const topY = h * 0.04;
      const topH = h * 0.085;

      const liveText = getZoneValue('meme-news', 'liveBadge', 'LIVE', options);
      const channelText = getZoneValue('meme-news', 'channel', 'NBS 24', options);
      const tagText = getZoneValue('meme-news', 'tag', '속 보', options);
      const headline = getZoneValue('meme-news', 'headline', '오늘도 레전드 표정 경신… 전국 네티즌 들썩', options);
      const ticker = getZoneValue('meme-news', 'ticker', '● 긴급 속보  실시간 포토부스 현장 연결 중  ● 레전드 짤 탄생 예고', options);

      const liveW = w * 0.13;
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(padX, topY, liveW, topH);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(padX + topH * 0.38, topY + topH * 0.5, topH * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `900 ${Math.round(topH * 0.5)}px Pretendard, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(liveText, padX + topH * 0.72, topY + topH * 0.53, liveW - topH * 0.85);

      const chW = w * 0.15;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.fillRect(w - padX - chW, topY, chW, topH);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `800 ${Math.round(topH * 0.45)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(channelText, w - padX - chW * 0.5, topY + topH * 0.53, chW - 10);

      const barY = h * 0.775;
      const headH = h * 0.115;
      const tickH = h * 0.072;
      const tagW = w * 0.2;

      ctx.fillStyle = '#dc2626';
      ctx.fillRect(padX, barY, tagW, headH);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(headH * 0.52)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagText, padX + tagW / 2, barY + headH * 0.52, tagW - 10);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.fillRect(padX + tagW, barY, w - padX * 2 - tagW, headH);
      ctx.fillStyle = '#0f172a';
      ctx.font = `900 ${Math.round(headH * 0.46)}px Pretendard, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(headline, padX + tagW + w * 0.022, barY + headH * 0.53, w - padX * 2 - tagW - w * 0.04);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(padX, barY + headH, w - padX * 2, tickH);
      ctx.fillStyle = '#facc15';
      ctx.font = `700 ${Math.round(tickH * 0.48)}px Pretendard, sans-serif`;
      ctx.fillText(ticker, padX + w * 0.018, barY + headH + tickH * 0.53, w - padX * 2 - w * 0.036);
      ctx.restore();
    },
  },
  {
    id: 'meme-interview',
    name: '예능·다큐 인터뷰',
    category: 'meme',
    badge: '예능',
    photoFile: 'meme-interview.jpg',
    previewCss: '#334155',
    editableZones: [
      { key: 'program', label: '프로그램명', defaultValue: '● 인간극장 SPECIAL', maxLength: 20, x: 0.04, y: 0.04, w: 0.28, h: 0.08 },
      { key: 'speaker', label: '인터뷰 이름표', defaultValue: '익명의 제보자 / 퇴근 희망자', maxLength: 24, x: 0.04, y: 0.71, w: 0.38, h: 0.085 },
      { key: 'quote', label: '예능 자막 대사', defaultValue: '솔직히 집에 가고 싶습니다...', maxLength: 30, x: 0.05, y: 0.82, w: 0.9, h: 0.13 },
    ],
    drawBackground: (ctx, w, h) =>
      drawRealPhotoBackground(ctx, w, h, 'meme-interview.jpg', '#1e293b', { blurPx: 2 }),
    drawForegroundOverlay: (ctx, w, h, options) => {
      ctx.save();
      const padX = w * 0.04;
      const topY = h * 0.04;

      const program = getZoneValue('meme-interview', 'program', '● 인간극장 SPECIAL', options);
      const speaker = getZoneValue('meme-interview', 'speaker', '익명의 제보자 / 퇴근 희망자', options);
      const rawQuote = getZoneValue('meme-interview', 'quote', '솔직히 집에 가고 싶습니다...', options);

      if (program.trim()) {
        ctx.fillStyle = 'rgba(0,0,0,0.68)';
        ctx.beginPath();
        ctx.roundRect(padX, topY, w * 0.28, h * 0.08, 8);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.font = `900 ${Math.round(h * 0.036)}px Pretendard, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(program, padX + w * 0.016, topY + h * 0.041, w * 0.25);
      }

      if (speaker.trim()) {
        const nameY = h * 0.71;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.beginPath();
        ctx.roundRect(padX, nameY, w * 0.38, h * 0.085, 6);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(padX, nameY, 6, h * 0.085);
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 ${Math.round(h * 0.034)}px Pretendard, sans-serif`;
        ctx.fillText(speaker, padX + 16, nameY + h * 0.044, w * 0.35);
      }

      if (rawQuote.trim()) {
        const quote = rawQuote.startsWith('"') ? rawQuote : `"${rawQuote}"`;
        ctx.font = `900 ${Math.round(h * 0.068)}px Pretendard, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = Math.max(6, Math.round(h * 0.014));
        ctx.strokeStyle = '#09090b';
        ctx.lineJoin = 'round';
        ctx.strokeText(quote, w * 0.5, h * 0.885, w * 0.9);
        ctx.fillStyle = '#fef08a';
        ctx.fillText(quote, w * 0.5, h * 0.885, w * 0.9);
      }
      ctx.restore();
    },
  },
  {
    id: 'meme-this-is-fine',
    name: '불타는 야근(괜찮아)',
    category: 'meme',
    badge: '직장인',
    photoFile: 'meme-this-is-fine.jpg',
    previewCss: '#9a3412',
    editableZones: [
      { key: 'bubble', label: '체념 말풍선', defaultValue: '괜찮아... 다 잘 될 거야...', maxLength: 24, x: 0.56, y: 0.08, w: 0.39, h: 0.16 },
    ],
    drawBackground: (ctx, w, h) => {
      // 실제 사무실 사진 + 실제 타오르는 화염 사진 스크린 합성!
      drawRealPhotoBackground(ctx, w, h, 'place-office.jpg', '#451a03', {
        tintOverlay: 'rgba(124, 45, 18, 0.45)',
      });
      const fireImg = getLoadedPresetPhoto('meme-this-is-fine.jpg');
      if (fireImg) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.88;
        drawImageCover(ctx, fireImg, 0, 0, w, h);
        ctx.restore();
      }
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      const txt = getZoneValue('meme-this-is-fine', 'bubble', '괜찮아... 다 잘 될 거야...', options);
      if (!txt.trim()) return;
      ctx.save();
      const bx = w * 0.56;
      const by = h * 0.08;
      const bw = w * 0.39;
      const bh = h * 0.16;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = Math.max(3, w * 0.004);
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#18181b';
      ctx.font = `900 ${Math.round(bh * 0.32)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, bx + bw / 2, by + bh / 2, bw - 20);
      ctx.restore();
    },
  },
  {
    id: 'meme-explosion',
    name: '화염 폭발 이펙트',
    category: 'meme',
    badge: '임팩트',
    photoFile: 'meme-explosion.jpg',
    previewCss: '#991b1b',
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'meme-explosion.jpg', '#450a0a'),
  },
  {
    id: 'meme-wanted',
    name: '지명수배 포스터',
    category: 'meme',
    badge: '수배',
    photoFile: 'meme-wanted.jpg',
    previewCss: '#d6b888',
    editableZones: [
      { key: 'title', label: '수배 상단 타이틀', defaultValue: 'W A N T E D', maxLength: 18, x: 0.04, y: 0.035, w: 0.92, h: 0.17 },
      { key: 'bounty', label: '현상금 / 죄목 칸', defaultValue: '₩ 1,000,000,000 · 너무 귀여운 죄', maxLength: 32, x: 0.04, y: 0.79, w: 0.92, h: 0.175 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'meme-wanted.jpg', '#d6ba8a'),
    drawForegroundOverlay: (ctx, w, h, options) => {
      ctx.save();
      const pad = Math.round(w * 0.03);
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = Math.max(4, w * 0.006);
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

      const title = getZoneValue('meme-wanted', 'title', 'W A N T E D', options);
      const bounty = getZoneValue('meme-wanted', 'bounty', '₩ 1,000,000,000 · 너무 귀여운 죄', options);

      ctx.fillStyle = 'rgba(239, 225, 193, 0.85)';
      ctx.fillRect(pad + 4, pad + 4, w - pad * 2 - 8, h * 0.17);
      ctx.fillStyle = '#451a03';
      ctx.font = `900 ${Math.round(h * 0.105)}px Georgia, Pretendard, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, w * 0.5, pad + h * 0.095, w - pad * 4);

      const footH = h * 0.17;
      ctx.fillStyle = 'rgba(239, 225, 193, 0.88)';
      ctx.fillRect(pad + 4, h - pad - footH - 4, w - pad * 2 - 8, footH);
      ctx.fillStyle = '#7c2d12';
      ctx.font = `900 ${Math.round(h * 0.046)}px Pretendard, Georgia, serif`;
      ctx.fillText(bounty, w * 0.5, h - pad - footH * 0.5, w - pad * 4);
      ctx.restore();
    },
  },
  {
    id: 'meme-heaven',
    name: '칼퇴 천국 후광',
    category: 'meme',
    badge: '힐링',
    photoFile: 'meme-heaven.jpg',
    previewCss: '#60a5fa',
    drawBackground: (ctx, w, h) => {
      drawRealPhotoBackground(ctx, w, h, 'meme-heaven.jpg', '#38bdf8', {
        tintOverlay: 'rgba(254, 249, 195, 0.18)',
      });
      // 인물 뒤 중심 황금빛 후광 강조
      const halo = ctx.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.42, Math.min(w, h) * 0.45);
      halo.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
      halo.addColorStop(0.5, 'rgba(254, 240, 138, 0.28)');
      halo.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'meme-boss',
    name: '게임 보스 등장',
    category: 'meme',
    badge: '게임',
    photoFile: 'meme-boss.jpg',
    previewCss: '#450a0a',
    editableZones: [
      { key: 'bossName', label: '보스 이름 · HP바', defaultValue: 'Lv.99 최종보스 · 월요일의 지배자', maxLength: 30, x: 0.04, y: 0.04, w: 0.92, h: 0.145 },
      { key: 'warning', label: '하단 경고 바', defaultValue: '▲ WARNING !  CHALLENGER APPROACHING  ▲', maxLength: 40, x: 0.02, y: 0.91, w: 0.96, h: 0.085 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'meme-boss.jpg', '#09090b'),
    drawForegroundOverlay: (ctx, w, h, options) => {
      ctx.save();
      const pad = w * 0.04;
      const topY = h * 0.04;
      const topH = h * 0.145;

      const bossName = getZoneValue('meme-boss', 'bossName', 'Lv.99 최종보스 · 월요일의 지배자', options);
      const warning = getZoneValue('meme-boss', 'warning', '▲ WARNING !  CHALLENGER APPROACHING  ▲', options);

      ctx.fillStyle = 'rgba(9, 9, 11, 0.82)';
      ctx.fillRect(pad, topY, w - pad * 2, topH);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(pad, topY, w - pad * 2, topH);

      ctx.fillStyle = '#fca5a5';
      ctx.font = `900 ${Math.round(h * 0.036)}px Pretendard, monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(bossName, pad + 14, topY + topH * 0.32, w - pad * 2 - 28);

      const barX = pad + 14;
      const barY = topY + topH * 0.58;
      const barW = w - pad * 2 - 28;
      const barH = topH * 0.25;
      ctx.fillStyle = '#27272a';
      ctx.fillRect(barX, barY, barW, barH);
      const hpGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      hpGrad.addColorStop(0, '#dc2626');
      hpGrad.addColorStop(1, '#f97316');
      ctx.fillStyle = hpGrad;
      ctx.fillRect(barX, barY, barW * 0.88, barH);

      ctx.fillStyle = 'rgba(220, 38, 38, 0.88)';
      ctx.fillRect(0, h - h * 0.085, w, h * 0.085);
      ctx.fillStyle = '#fef08a';
      ctx.font = `900 ${Math.round(h * 0.036)}px Pretendard, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(warning, w * 0.5, h - h * 0.042, w * 0.94);
      ctx.restore();
    },
  },
  {
    id: 'meme-redcarpet',
    name: '시상식 레드카펫',
    category: 'meme',
    badge: '셀럽',
    photoFile: 'meme-redcarpet.jpg',
    previewCss: '#7f1d1d',
    editableZones: [
      { key: 'logo', label: '시상식 타이틀 배지', defaultValue: '🏆 2026 올해의 대상 수상', maxLength: 22, x: 0.25, y: 0.04, w: 0.5, h: 0.09 },
    ],
    drawBackground: (ctx, w, h) =>
      drawRealPhotoBackground(ctx, w, h, 'meme-redcarpet.jpg', '#450a0a', { blurPx: 1.5 }),
    drawForegroundOverlay: (ctx, w, h, options) => {
      const logo = getZoneValue('meme-redcarpet', 'logo', '🏆 2026 올해의 대상 수상', options);
      drawTopPillBadge(ctx, w * 0.25, h * 0.04, w * 0.5, h * 0.09, logo, 'rgba(69,10,10,0.88)', '#fde047', '#f59e0b');
    },
  },
  {
    id: 'meme-space',
    name: '우주 뇌정지',
    category: 'meme',
    badge: '우주',
    photoFile: 'meme-space.jpg',
    previewCss: '#0f172a',
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'meme-space.jpg', '#020617'),
  },
  {
    id: 'meme-win98',
    name: '윈도우 98 PC',
    category: 'meme',
    badge: '레트로',
    photoFile: 'meme-win98.jpg',
    previewCss: '#008080',
    editableZones: [
      { key: 'windowTitle', label: '창 제목 타이틀바', defaultValue: '포토부스98.exe - [실시간 촬영]', maxLength: 30, x: 0.015, y: 0.01, w: 0.82, h: 0.08 },
      { key: 'statusBar', label: '하단 상태바 문구', defaultValue: '준비 완료 | AI 누끼 드라이버 정상 작동 중', maxLength: 36, x: 0.015, y: 0.925, w: 0.97, h: 0.068 },
    ],
    drawBackground: (ctx, w, h) => drawRealPhotoBackground(ctx, w, h, 'meme-win98.jpg', '#008080'),
    drawForegroundOverlay: (ctx, w, h, options) => {
      ctx.save();
      const border = Math.max(6, Math.round(w * 0.014));
      const titleH = Math.max(26, Math.round(h * 0.075));
      const statusH = Math.max(20, Math.round(h * 0.06));

      const windowTitle = getZoneValue('meme-win98', 'windowTitle', '포토부스98.exe - [실시간 촬영]', options);
      const statusBar = getZoneValue('meme-win98', 'statusBar', '준비 완료 | AI 누끼 드라이버 정상 작동 중', options);

      ctx.fillStyle = '#c0c0c0';
      ctx.fillRect(0, 0, w, titleH + border);
      ctx.fillRect(0, h - statusH - border, w, statusH + border);
      ctx.fillRect(0, 0, border, h);
      ctx.fillRect(w - border, 0, border, h);

      const titleGrad = ctx.createLinearGradient(border, 0, w - border, 0);
      titleGrad.addColorStop(0, '#000080');
      titleGrad.addColorStop(1, '#1084d0');
      ctx.fillStyle = titleGrad;
      ctx.fillRect(border, border * 0.6, w - border * 2, titleH - border * 0.4);

      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.round(titleH * 0.46)}px "Malgun Gothic", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(windowTitle, border * 2, border * 0.6 + (titleH - border * 0.4) / 2, w * 0.78);

      const btnSize = Math.round(titleH * 0.65);
      const btnY = border * 0.6 + (titleH - border * 0.4 - btnSize) / 2;
      ['_', '□', '×'].forEach((lbl, idx) => {
        const bx = w - border * 1.5 - (3 - idx) * (btnSize + 3);
        ctx.fillStyle = '#c0c0c0';
        ctx.fillRect(bx, btnY, btnSize, btnSize);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx, btnY, btnSize, btnSize);
        ctx.fillStyle = '#000000';
        ctx.font = `700 ${Math.round(btnSize * 0.65)}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(lbl, bx + btnSize / 2, btnY + btnSize / 2 + 1);
      });

      ctx.fillStyle = '#000000';
      ctx.font = `600 ${Math.round(statusH * 0.46)}px "Malgun Gothic", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(statusBar, border * 2, h - statusH / 2 - border * 0.3, w - border * 4);
      ctx.restore();
    },
  },
  {
    id: 'meme-manga',
    name: '만화 집중선 (충격)',
    category: 'meme',
    badge: '충격',
    previewCss: 'repeating-conic-gradient(from 0deg, #ffffff 0deg 6deg, #18181b 6deg 9deg)',
    editableZones: [
      { key: 'sfx', label: '만화 효과음/대사', defaultValue: '두둥!!', placeholder: '예: 두둥!! / 실화냐?!', maxLength: 18, x: 0.05, y: 0.78, w: 0.9, h: 0.16 },
    ],
    drawBackground: (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.65, '#f4f4f5');
      grad.addColorStop(1, '#d4d4d8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.hypot(w, h) * 0.75;
      const innerR = Math.min(w, h) * 0.28;
      ctx.save();
      ctx.fillStyle = '#18181b';
      const rays = 64;
      for (let i = 0; i < rays; i++) {
        const angle = (i / rays) * Math.PI * 2;
        const spread = ((i % 3 === 0 ? 1.8 : 0.9) * Math.PI) / rays;
        const rStart = innerR * (0.85 + (i % 5) * 0.09);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * rStart, cy + Math.sin(angle) * rStart);
        ctx.lineTo(cx + Math.cos(angle - spread) * maxR, cy + Math.sin(angle - spread) * maxR);
        ctx.lineTo(cx + Math.cos(angle + spread) * maxR, cy + Math.sin(angle + spread) * maxR);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.hypot(w, h) * 0.75;
      const innerR = Math.min(w, h) * 0.46;
      ctx.save();
      ctx.fillStyle = 'rgba(24, 24, 27, 0.72)';
      const rays = 24;
      for (let i = 0; i < rays; i++) {
        const angle = (i / rays) * Math.PI * 2 + 0.07;
        const spread = (0.65 * Math.PI) / rays;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
        ctx.lineTo(cx + Math.cos(angle - spread) * maxR, cy + Math.sin(angle - spread) * maxR);
        ctx.lineTo(cx + Math.cos(angle + spread) * maxR, cy + Math.sin(angle + spread) * maxR);
        ctx.closePath();
        ctx.fill();
      }

      const sfx = getZoneValue('meme-manga', 'sfx', '두둥!!', options);
      if (sfx.trim()) {
        ctx.font = `900 ${Math.round(h * 0.11)}px Pretendard, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(8, Math.round(h * 0.022));
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(sfx, w * 0.5, h * 0.86, w * 0.88);
        ctx.fillStyle = '#09090b';
        ctx.fillText(sfx, w * 0.5, h * 0.86, w * 0.88);
      }
      ctx.restore();
    },
  },
  {
    id: 'meme-idphoto',
    name: '민증·증명사진관',
    category: 'meme',
    badge: '증명',
    previewCss: 'radial-gradient(circle at 50% 35%, #dbeafe 0%, #3b82f6 65%, #1d4ed8 100%)',
    drawBackground: (ctx, w, h) => {
      drawStudioSolid(ctx, w, h, '#93c5fd', '#2563eb');
    },
  },

  // ═══════════════════════════════════════════════════════
  // 4. 사용자 직접 업로드 / 붙여넣기
  // ═══════════════════════════════════════════════════════
  {
    id: 'custom-upload',
    name: '내 이미지 배경',
    category: 'custom',
    badge: 'Ctrl+V',
    previewCss:
      'repeating-conic-gradient(#3f3f46 0% 25%, #27272a 0% 50%) 50% / 14px 14px',
    drawBackground: (ctx, w, h, options) => {
      if (options?.customImage && options.customImage.complete && options.customImage.naturalWidth > 0) {
        drawImageCover(ctx, options.customImage, 0, 0, w, h);
      } else {
        drawStudioSolid(ctx, w, h, '#27272a', '#18181b');
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = `600 ${Math.round(Math.min(w, h) * 0.042)}px Pretendard, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('이미지를 업로드하거나 Ctrl+V로 붙여넣으세요', w / 2, h / 2);
        ctx.restore();
      }
    },
  },
];

export function getBackgroundPreset(id: string): BackgroundPreset {
  return BACKGROUND_PRESETS.find((preset) => preset.id === id) ?? BACKGROUND_PRESETS[0];
}
