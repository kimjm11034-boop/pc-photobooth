import type { BackgroundDrawOptions, BackgroundPreset, TemplateTextZone } from '../types/photobooth';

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
  // 2. 현실 상황 · 장소 알리바이 짤 (14종)
  // ═══════════════════════════════════════════════════════
  {
    id: 'place-pcbang',
    name: 'PC방 밤샘 게이머',
    category: 'place',
    badge: '피방',
    previewCss: 'linear-gradient(135deg, #09090b 0%, #1e1b4b 50%, #ec4899 100%)',
    editableZones: [
      { key: 'seat', label: 'PC방 좌석 번호', defaultValue: '🎮 37번 좌석 · 이용 중', maxLength: 18, x: 0.03, y: 0.04, w: 0.28, h: 0.085 },
      { key: 'timer', label: '남은 시간 · 주문 팝업', defaultValue: '남은 시간 04:29 · 짜계치 주문완료', maxLength: 28, x: 0.61, y: 0.04, w: 0.36, h: 0.095 },
    ],
    drawBackground: (ctx, w, h) => {
      // 어두운 PC방 실내 + RGB 벽면 조명
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#07070c');
      bg.addColorStop(0.5, '#111124');
      bg.addColorStop(1, '#1a0b24');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 천장 RGB LED 바
      const ledGrad = ctx.createLinearGradient(0, 0, w, 0);
      ledGrad.addColorStop(0, '#22d3ee');
      ledGrad.addColorStop(0.5, '#a855f7');
      ledGrad.addColorStop(1, '#ec4899');
      ctx.fillStyle = ledGrad;
      ctx.fillRect(w * 0.08, h * 0.14, w * 0.84, Math.max(4, h * 0.01));

      // 뒤쪽 PC방 좌석 파티션 + 줄지어 켜진 게이밍 모니터들
      const monitors = [0.06, 0.29, 0.56, 0.78];
      monitors.forEach((mx, i) => {
        const mw = w * 0.17;
        const mh = h * 0.22;
        const my = h * 0.38;
        ctx.fillStyle = '#18181b';
        ctx.fillRect(w * mx - 4, my - 4, mw + 8, mh + 8);
        const scrGrad = ctx.createLinearGradient(w * mx, my, w * mx + mw, my + mh);
        scrGrad.addColorStop(0, i % 2 === 0 ? '#0ea5e9' : '#d946ef');
        scrGrad.addColorStop(1, i % 2 === 0 ? '#312e81' : '#7c2d12');
        ctx.fillStyle = scrGrad;
        ctx.fillRect(w * mx, my, mw, mh);

        // 게이밍 의자 등받이 실루엣
        ctx.fillStyle = '#1f2028';
        ctx.beginPath();
        ctx.roundRect(w * mx + mw * 0.18, my + mh * 0.62, mw * 0.64, h * 0.36, 14);
        ctx.fill();
        ctx.strokeStyle = i % 2 === 0 ? '#ef4444' : '#38bdf8';
        ctx.lineWidth = 3;
        ctx.stroke();
      });

      // 하단 RGB 글로우
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.9, 10, w * 0.5, h * 0.9, w * 0.55);
      glow.addColorStop(0, 'rgba(168, 85, 247, 0.35)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      const seat = getZoneValue('place-pcbang', 'seat', '🎮 37번 좌석 · 이용 중', options);
      const timer = getZoneValue('place-pcbang', 'timer', '남은 시간 04:29 · 짜계치 주문완료', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.28, h * 0.085, seat, 'rgba(15,23,42,0.88)', '#38bdf8', '#22d3ee');
      drawTopPillBadge(ctx, w * 0.61, h * 0.04, w * 0.36, h * 0.095, timer, 'rgba(24,24,27,0.9)', '#fde047', '#a855f7');
    },
  },
  {
    id: 'place-library',
    name: '도서관 열공 중',
    category: 'place',
    badge: '도서관',
    previewCss: 'linear-gradient(180deg, #451a03 0%, #78350f 55%, #14532d 100%)',
    editableZones: [
      { key: 'sign', label: '열람실 표지판', defaultValue: '🤫 정숙 · 제1열람실', maxLength: 18, x: 0.03, y: 0.04, w: 0.27, h: 0.08 },
      { key: 'studyTime', label: '하단 순공 타이머', defaultValue: '🔥 순공 시간 06:42:18 · 시험기간', maxLength: 30, x: 0.22, y: 0.85, w: 0.56, h: 0.1 },
    ],
    drawBackground: (ctx, w, h) => {
      ctx.fillStyle = '#2c1810';
      ctx.fillRect(0, 0, w, h);

      // 원목 책장 선반 & 꽂힌 책들
      const colors = ['#991b1b', '#1e3a8a', '#166534', '#92400e', '#581c87', '#334155', '#b45309'];
      const shelves = 4;
      const shelfH = (h * 0.72) / shelves;
      for (let s = 0; s < shelves; s++) {
        const sy = h * 0.06 + s * shelfH;
        // 선반 나무판
        ctx.fillStyle = '#5c341f';
        ctx.fillRect(0, sy + shelfH - 10, w, 12);

        let bx = 12;
        let idx = s * 17;
        while (bx < w - 12) {
          const bw = 18 + ((idx * 13) % 18);
          const bh = shelfH * (0.58 + ((idx * 7) % 28) / 100);
          ctx.fillStyle = colors[idx % colors.length];
          ctx.fillRect(bx, sy + shelfH - 10 - bh, bw - 2, bh);
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.fillRect(bx + 3, sy + shelfH - 10 - bh + 8, bw - 8, 3);
          bx += bw;
          idx++;
        }
      }

      // 따뜻한 녹색 도서관 램프 불빛
      const lamp = ctx.createRadialGradient(w * 0.2, h * 0.75, 10, w * 0.2, h * 0.75, w * 0.45);
      lamp.addColorStop(0, 'rgba(254, 240, 138, 0.32)');
      lamp.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, w, h);

      // 하단 원목 열람실 책상
      ctx.fillStyle = '#6b3e26';
      ctx.fillRect(0, h * 0.78, w, h * 0.22);
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      const sign = getZoneValue('place-library', 'sign', '🤫 정숙 · 제1열람실', options);
      const study = getZoneValue('place-library', 'studyTime', '🔥 순공 시간 06:42:18 · 시험기간', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.27, h * 0.08, sign, 'rgba(254,252,232,0.94)', '#451a03', '#d97706');
      drawTopPillBadge(ctx, w * 0.22, h * 0.85, w * 0.56, h * 0.1, study, 'rgba(15,23,42,0.88)', '#fef08a', '#f59e0b');
    },
  },
  {
    id: 'place-office',
    name: '회사 사무실 (근무중)',
    category: 'place',
    badge: '회사',
    previewCss: 'linear-gradient(180deg, #cbd5e1 0%, #94a3b8 55%, #475569 100%)',
    editableZones: [
      { key: 'clock', label: '근무 시간 · 상태', defaultValue: '🏢 AM 11:20 · 열심히 일하는 중', maxLength: 26, x: 0.03, y: 0.04, w: 0.36, h: 0.085 },
      { key: 'memo', label: '모니터 포스트잇', defaultValue: '오늘 칼퇴 가능?!', maxLength: 16, x: 0.75, y: 0.22, w: 0.21, h: 0.16 },
    ],
    drawBackground: (ctx, w, h) => {
      // 밝은 오피스 벽면 + 천장 LED 형광등
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(w * 0.12, h * 0.03, w * 0.28, h * 0.035);
      ctx.fillRect(w * 0.58, h * 0.03, w * 0.28, h * 0.035);

      // 큰 사무실 창문 + 블라인드
      const wx = w * 0.06;
      const wy = h * 0.14;
      const ww = w * 0.58;
      const wh = h * 0.48;
      const sky = ctx.createLinearGradient(0, wy, 0, wy + wh);
      sky.addColorStop(0, '#7dd3fc');
      sky.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = sky;
      ctx.fillRect(wx, wy, ww, wh);

      // 창밖 빌딩 실루엣
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(wx + ww * 0.08, wy + wh * 0.35, ww * 0.18, wh * 0.65);
      ctx.fillRect(wx + ww * 0.32, wy + wh * 0.22, ww * 0.22, wh * 0.78);
      ctx.fillRect(wx + ww * 0.62, wy + wh * 0.42, ww * 0.25, wh * 0.58);

      // 블라인드 살
      ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
      for (let by = wy; by < wy + wh * 0.55; by += 14) {
        ctx.fillRect(wx, by, ww, 5);
      }

      // 사무실 파티션 & 책상
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, h * 0.62, w, h * 0.16);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, h * 0.78, w, h * 0.22);

      // 우측 노란 포스트잇 보드
      ctx.fillStyle = '#fef08a';
      ctx.shadowColor = 'rgba(0,0,0,0.12)';
      ctx.shadowBlur = 10;
      ctx.fillRect(w * 0.75, h * 0.22, w * 0.21, h * 0.16);
      ctx.shadowBlur = 0;
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      const clock = getZoneValue('place-office', 'clock', '🏢 AM 11:20 · 열심히 일하는 중', options);
      const memo = getZoneValue('place-office', 'memo', '오늘 칼퇴 가능?!', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.36, h * 0.085, clock, 'rgba(15,23,42,0.86)', '#ffffff');

      ctx.save();
      ctx.fillStyle = '#713f12';
      ctx.font = `800 ${Math.round(h * 0.036)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(memo, w * 0.855, h * 0.3, w * 0.19);
      ctx.restore();
    },
  },
  {
    id: 'place-meeting',
    name: '긴급 회의실 발표',
    category: 'place',
    badge: '회의실',
    previewCss: 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 68%, #334155 69%, #1e293b 100%)',
    editableZones: [
      { key: 'pptTitle', label: '회의실 스크린 PPT 제목', defaultValue: '📊 2026 Q4 긴급 실적 보고', maxLength: 24, x: 0.16, y: 0.11, w: 0.68, h: 0.13 },
      { key: 'zoomBar', label: '하단 회의 상태바', defaultValue: '🎙️ 발표 진행 중 · 팀장님 집중 시청 중', maxLength: 30, x: 0.2, y: 0.87, w: 0.6, h: 0.09 },
    ],
    drawBackground: (ctx, w, h, options) => {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, w, h);

      // 회의실 대형 프로젝터/화이트보드 스크린
      const sx = w * 0.14;
      const sy = h * 0.09;
      const sw = w * 0.72;
      const sh = h * 0.56;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 6;
      ctx.strokeRect(sx, sy, sw, sh);

      // PPT 상단 파란 헤더바
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(sx + 3, sy + 3, sw - 6, sh * 0.24);

      const pptTitle = getZoneValue('place-meeting', 'pptTitle', '📊 2026 Q4 긴급 실적 보고', options);
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(sh * 0.11)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pptTitle, sx + sw / 2, sy + sh * 0.13, sw - 30);
      ctx.restore();

      // PPT 차트 막대그래프 장식
      const bars = [0.22, 0.36, 0.28, 0.48, 0.64, 0.78];
      bars.forEach((bh, i) => {
        const bw = (sw * 0.45) / bars.length;
        const bx = sx + sw * 0.08 + i * (bw + 8);
        const barH = sh * 0.52 * bh;
        ctx.fillStyle = i === bars.length - 1 ? '#ef4444' : '#3b82f6';
        ctx.fillRect(bx, sy + sh * 0.88 - barH, bw, barH);
      });

      // 우측 요약 텍스트 라인
      ctx.fillStyle = '#cbd5e1';
      for (let r = 0; r < 4; r++) {
        ctx.fillRect(sx + sw * 0.62, sy + sh * (0.36 + r * 0.12), sw * (0.28 - (r % 2) * 0.06), 10);
      }

      // 회의 테이블
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, h * 0.72, w, h * 0.28);
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      const zoomBar = getZoneValue('place-meeting', 'zoomBar', '🎙️ 발표 진행 중 · 팀장님 집중 시청 중', options);
      drawTopPillBadge(ctx, w * 0.2, h * 0.87, w * 0.6, h * 0.09, zoomBar, 'rgba(15,23,42,0.9)', '#ffffff', '#38bdf8');
    },
  },
  {
    id: 'place-beach',
    name: '에메랄드 해변 여행',
    category: 'place',
    badge: '여행',
    previewCss: 'linear-gradient(180deg, #38bdf8 0%, #bae6fd 45%, #14b8a6 68%, #fde68a 100%)',
    editableZones: [
      { key: 'location', label: '여행지 위치 태그', defaultValue: '🏝️ 제주 협재 · 휴가 즐기는 중', maxLength: 24, x: 0.03, y: 0.04, w: 0.35, h: 0.085 },
    ],
    drawBackground: (ctx, w, h) => {
      // 맑은 하늘
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(1, '#bae6fd');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.55);

      // 태양
      const sun = ctx.createRadialGradient(w * 0.84, h * 0.18, 6, w * 0.84, h * 0.18, w * 0.16);
      sun.addColorStop(0, '#fffbeb');
      sun.addColorStop(0.4, 'rgba(253, 224, 71, 0.7)');
      sun.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, w, h);

      // 뭉게구름
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      const clouds = [
        [0.18, 0.22, 0.07],
        [0.24, 0.2, 0.085],
        [0.31, 0.23, 0.065],
        [0.64, 0.28, 0.06],
        [0.7, 0.26, 0.075],
      ];
      for (const [cx, cy, cr] of clouds) {
        ctx.beginPath();
        ctx.arc(w * cx, h * cy, w * cr, 0, Math.PI * 2);
        ctx.fill();
      }

      // 에메랄드 바다
      const sea = ctx.createLinearGradient(0, h * 0.52, 0, h * 0.78);
      sea.addColorStop(0, '#0284c7');
      sea.addColorStop(0.55, '#14b8a6');
      sea.addColorStop(1, '#5eead4');
      ctx.fillStyle = sea;
      ctx.fillRect(0, h * 0.52, w, h * 0.26);

      // 파도 거품 & 백사장
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(0, h * 0.75, w, h * 0.03);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(0, h * 0.77, w, h * 0.23);

      // 좌측 야자수 잎 실루엣
      ctx.save();
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = Math.max(8, w * 0.012);
      ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(0, h * 0.12);
        ctx.quadraticCurveTo(w * (0.12 + i * 0.03), h * (0.04 + i * 0.06), w * (0.24 - i * 0.02), h * (0.14 + i * 0.07));
        ctx.stroke();
      }
      ctx.restore();
    },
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
    previewCss: 'linear-gradient(180deg, #0f172a 0%, #1e3a8a 42%, #93c5fd 78%, #cbd5e1 100%)',
    editableZones: [
      { key: 'flight', label: '출국 전광판 항공편', defaultValue: '✈️ ICN → TOKYO · BOARDING NOW', maxLength: 32, x: 0.14, y: 0.05, w: 0.72, h: 0.12 },
    ],
    drawBackground: (ctx, w, h, options) => {
      // 하늘 + 공항 통유리창
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.74);
      sky.addColorStop(0, '#1d4ed8');
      sky.addColorStop(0.55, '#60a5fa');
      sky.addColorStop(1, '#fed7aa');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.74);

      // 활주로 & 공항 바닥
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, h * 0.72, w, h * 0.28);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, h * 0.84, w, h * 0.16);

      // 창밖 비행기 실루엣
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(w * 0.76, h * 0.58, w * 0.14, h * 0.036, -0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w * 0.86, h * 0.56);
      ctx.lineTo(w * 0.91, h * 0.44);
      ctx.lineTo(w * 0.89, h * 0.57);
      ctx.fill();
      ctx.restore();

      // 공항 유리 프레임 세로 기둥
      ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
      for (let gx = w * 0.2; gx < w; gx += w * 0.2) {
        ctx.fillRect(gx, 0, 8, h * 0.84);
      }

      // 상단 출발 전광판
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.roundRect(w * 0.14, h * 0.05, w * 0.72, h * 0.12, 10);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();

      const flight = getZoneValue('place-airport', 'flight', '✈️ ICN → TOKYO · BOARDING NOW', options);
      ctx.fillStyle = '#facc15';
      ctx.font = `900 ${Math.round(h * 0.044)}px ui-monospace, Pretendard, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(flight, w * 0.5, h * 0.112, w * 0.68);
    },
  },
  {
    id: 'place-gym',
    name: '헬스장 오운완',
    category: 'place',
    badge: '운동',
    previewCss: 'linear-gradient(135deg, #18181b 0%, #27272a 55%, #84cc16 100%)',
    editableZones: [
      { key: 'neon', label: '헬스장 네온 문구', defaultValue: '💪 NO PAIN NO GAIN', maxLength: 22, x: 0.18, y: 0.08, w: 0.64, h: 0.12 },
      { key: 'record', label: '오운완 운동 기록', defaultValue: '🔥 오운완 인증 · 3대 500 도전 중', maxLength: 28, x: 0.22, y: 0.85, w: 0.56, h: 0.095 },
    ],
    drawBackground: (ctx, w, h, options) => {
      ctx.fillStyle = '#141418';
      ctx.fillRect(0, 0, w, h);

      // 거울 벽 반사 대각선 광택
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.beginPath();
      ctx.moveTo(w * 0.15, 0);
      ctx.lineTo(w * 0.4, 0);
      ctx.lineTo(w * 0.18, h);
      ctx.lineTo(0, h);
      ctx.fill();

      // 벽면 라임 네온 사인
      const neon = getZoneValue('place-gym', 'neon', '💪 NO PAIN NO GAIN', options);
      ctx.save();
      ctx.shadowColor = '#84cc16';
      ctx.shadowBlur = 22;
      ctx.fillStyle = '#bef264';
      ctx.font = `900 ${Math.round(h * 0.062)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(neon, w * 0.5, h * 0.14, w * 0.72);
      ctx.restore();

      // 뒤쪽 덤벨 랙 실루엣
      ctx.fillStyle = '#27272a';
      ctx.fillRect(w * 0.04, h * 0.66, w * 0.92, h * 0.04);
      ctx.fillStyle = '#3f3f46';
      for (let dx = w * 0.08; dx < w * 0.9; dx += w * 0.09) {
        ctx.beginPath();
        ctx.arc(dx, h * 0.64, h * 0.036, 0, Math.PI * 2);
        ctx.arc(dx + w * 0.035, h * 0.64, h * 0.036, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#1c1c22';
      ctx.fillRect(0, h * 0.78, w, h * 0.22);
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      const rec = getZoneValue('place-gym', 'record', '🔥 오운완 인증 · 3대 500 도전 중', options);
      drawTopPillBadge(ctx, w * 0.22, h * 0.85, w * 0.56, h * 0.095, rec, 'rgba(9,9,11,0.88)', '#bef264', '#84cc16');
    },
  },
  {
    id: 'place-city-night',
    name: '도심 네온 밤거리',
    category: 'place',
    badge: '밤거리',
    previewCss: 'linear-gradient(180deg, #090916 0%, #1e1b4b 55%, #ec4899 100%)',
    editableZones: [
      { key: 'spot', label: '밤거리 위치 태그', defaultValue: '🌃 홍대 · 강남 불금 산책 중', maxLength: 24, x: 0.03, y: 0.04, w: 0.35, h: 0.085 },
    ],
    drawBackground: (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#050510');
      sky.addColorStop(0.6, '#13132b');
      sky.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // 고층 빌딩 실루엣 + 창문 불빛
      const bldgs = [
        [0.02, 0.24, 0.16],
        [0.19, 0.16, 0.15],
        [0.36, 0.28, 0.14],
        [0.54, 0.18, 0.16],
        [0.72, 0.22, 0.14],
        [0.86, 0.14, 0.14],
      ];
      bldgs.forEach(([bx, by, bw], bi) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(w * bx, h * by, w * bw, h * (1 - by));
        for (let wy = h * (by + 0.05); wy < h * 0.78; wy += 24) {
          for (let wx = w * (bx + 0.02); wx < w * (bx + bw - 0.02); wx += 18) {
            if ((Math.floor(wx + wy) + bi) % 3 !== 0) {
              ctx.fillStyle = (Math.floor(wx) + bi) % 2 === 0 ? 'rgba(253, 224, 71, 0.55)' : 'rgba(56, 189, 248, 0.45)';
              ctx.fillRect(wx, wy, 9, 12);
            }
          }
        }
      });

      // 한글 네온 간판들
      const signs = [
        [0.06, 0.44, '#ec4899', '24시 포차'],
        [0.78, 0.38, '#22d3ee', '코인노래방'],
        [0.8, 0.54, '#facc15', '치맥펍'],
      ] as const;
      ctx.save();
      for (const [sx, sy, col, label] of signs) {
        ctx.fillStyle = 'rgba(9, 9, 11, 0.85)';
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(w * sx, h * sy, w * 0.15, h * 0.085, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.font = `900 ${Math.round(h * 0.036)}px Pretendard, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, w * sx + w * 0.075, h * sy + h * 0.043);
      }

      // 가로등 보케 빛망울
      const bokeh = [
        [0.14, 0.78, 0.08, 'rgba(251, 191, 36, 0.35)'],
        [0.86, 0.76, 0.09, 'rgba(244, 114, 182, 0.35)'],
        [0.3, 0.68, 0.06, 'rgba(56, 189, 248, 0.3)'],
      ] as const;
      for (const [kx, ky, kr, col] of bokeh) {
        const g = ctx.createRadialGradient(w * kx, h * ky, 0, w * kx, h * ky, Math.min(w, h) * kr);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(w * kx, h * ky, Math.min(w, h) * kr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      const spot = getZoneValue('place-city-night', 'spot', '🌃 홍대 · 강남 불금 산책 중', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.35, h * 0.085, spot, 'rgba(9,9,11,0.85)', '#f5d0fe', '#ec4899');
    },
  },
  {
    id: 'place-day-street',
    name: '햇살 낮 카페거리',
    category: 'place',
    badge: '낮거리',
    previewCss: 'linear-gradient(180deg, #38bdf8 0%, #e0f2fe 45%, #fef3c7 75%, #d6d3d1 100%)',
    editableZones: [
      { key: 'cafe', label: '거리 · 카페 위치 태그', defaultValue: '☀️ 성수동 카페거리 · 외출 중', maxLength: 24, x: 0.03, y: 0.04, w: 0.36, h: 0.085 },
    ],
    drawBackground: (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.52);
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.52);

      // 감성 벽돌 카페 건물 외벽
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(w * 0.06, h * 0.24, w * 0.44, h * 0.56);
      ctx.fillStyle = '#e7e5e4';
      ctx.fillRect(w * 0.54, h * 0.28, w * 0.4, h * 0.52);

      // 스트라이프 카페 어닝
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#ffffff';
        ctx.fillRect(w * 0.08 + i * (w * 0.05), h * 0.38, w * 0.05, h * 0.08);
      }

      // 가로수 녹음
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(w * 0.9, h * 0.36, w * 0.12, 0, Math.PI * 2);
      ctx.arc(w * 0.04, h * 0.3, w * 0.09, 0, Math.PI * 2);
      ctx.fill();

      // 보도블럭 거리
      ctx.fillStyle = '#d6d3d1';
      ctx.fillRect(0, h * 0.78, w, h * 0.22);
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      const cafe = getZoneValue('place-day-street', 'cafe', '☀️ 성수동 카페거리 · 외출 중', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.36, h * 0.085, cafe, 'rgba(255,255,255,0.94)', '#14532d', '#86efac');
    },
  },
  {
    id: 'place-rainy-street',
    name: '비 오는 밤 정류장',
    category: 'place',
    badge: '비오는밤',
    previewCss: 'linear-gradient(180deg, #0f172a 0%, #1e293b 55%, #38bdf8 100%)',
    editableZones: [
      { key: 'bus', label: '버스 도착 안내판', defaultValue: '🌧️ 곧 도착 · 집 가는 막차 대기 중', maxLength: 28, x: 0.56, y: 0.04, w: 0.41, h: 0.09 },
    ],
    drawBackground: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#090d16');
      grad.addColorStop(0.65, '#1e293b');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 젖은 도로 위 가로등 반사광
      const glows = [
        [0.18, 0.52, '#fbbf24'],
        [0.82, 0.48, '#38bdf8'],
        [0.45, 0.58, '#f43f5e'],
      ] as const;
      for (const [gx, gy, col] of glows) {
        const g = ctx.createRadialGradient(w * gx, h * gy, 0, w * gx, h * gy, w * 0.16);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // 사선 빗줄기
      ctx.save();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 95; i++) {
        const rx = (((i * 173) % 1000) / 1000) * w;
        const ry = (((i * 293) % 1000) / 1000) * h;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 26);
        ctx.stroke();
      }
      ctx.restore();
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      const bus = getZoneValue('place-rainy-street', 'bus', '🌧️ 곧 도착 · 집 가는 막차 대기 중', options);
      drawTopPillBadge(ctx, w * 0.56, h * 0.04, w * 0.41, h * 0.09, bus, 'rgba(15,23,42,0.9)', '#bae6fd', '#38bdf8');
    },
  },
  {
    id: 'place-karaoke',
    name: '노래방 열창 중',
    category: 'place',
    badge: '노래방',
    previewCss: 'radial-gradient(circle at 50% 20%, #f43f5e 0%, #581c87 55%, #09090b 100%)',
    editableZones: [
      { key: 'reserve', label: '노래방 예약 표시', defaultValue: '🎤 예약 03곡 · 100점 도전', maxLength: 22, x: 0.03, y: 0.04, w: 0.31, h: 0.085 },
      { key: 'lyrics', label: '노래방 가사 자막', defaultValue: '♪ 지금 이 순간~ 마법처럼 ♪', maxLength: 28, x: 0.08, y: 0.83, w: 0.84, h: 0.12 },
    ],
    drawBackground: (ctx, w, h) => {
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.15, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
      bg.addColorStop(0, '#be185d');
      bg.addColorStop(0.45, '#3b0764');
      bg.addColorStop(1, '#09090b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 미러볼 + 사방 스포트라이트 점
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.12, Math.min(w, h) * 0.065, 0, Math.PI * 2);
      ctx.fill();

      const dots = ['#22d3ee', '#f472b6', '#facc15', '#4ade80', '#a78bfa'];
      for (let i = 0; i < 45; i++) {
        ctx.fillStyle = dots[i % dots.length];
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc((((i * 211) % 1000) / 1000) * w, (((i * 389) % 1000) / 1000) * h, 4 + (i % 4) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      const res = getZoneValue('place-karaoke', 'reserve', '🎤 예약 03곡 · 100점 도전', options);
      const lyrics = getZoneValue('place-karaoke', 'lyrics', '♪ 지금 이 순간~ 마법처럼 ♪', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.31, h * 0.085, res, 'rgba(9,9,11,0.85)', '#fde047', '#ec4899');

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
    },
  },
  {
    id: 'place-subway',
    name: '지하철 출근길',
    category: 'place',
    badge: '지하철',
    previewCss: 'linear-gradient(180deg, #e2e8f0 0%, #cbd5e1 45%, #16a34a 46%, #1e293b 100%)',
    editableZones: [
      { key: 'station', label: '지하철 역 안내 전광판', defaultValue: '🚇 2호선 · 이번 역은 강남역입니다', maxLength: 28, x: 0.16, y: 0.05, w: 0.68, h: 0.11 },
    ],
    drawBackground: (ctx, w, h, options) => {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, w, h);

      // 지하철 창문 (어두운 터널)
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(w * 0.06, h * 0.24, w * 0.38, h * 0.38, 12);
      ctx.roundRect(w * 0.56, h * 0.24, w * 0.38, h * 0.38, 12);
      ctx.fill();

      // 2호선 그린 포인트 라인 & 좌석
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(0, h * 0.68, w, h * 0.05);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, h * 0.73, w, h * 0.27);

      // 천장 손잡이 링
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4;
      for (const hx of [0.18, 0.36, 0.64, 0.82]) {
        ctx.beginPath();
        ctx.moveTo(w * hx, h * 0.17);
        ctx.lineTo(w * hx, h * 0.26);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(w * hx, h * 0.3, h * 0.04, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 상단 LCD 노선 전광판
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.roundRect(w * 0.16, h * 0.05, w * 0.68, h * 0.11, 10);
      ctx.fill();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      const station = getZoneValue('place-subway', 'station', '🚇 2호선 · 이번 역은 강남역입니다', options);
      ctx.fillStyle = '#4ade80';
      ctx.font = `900 ${Math.round(h * 0.042)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(station, w * 0.5, h * 0.105, w * 0.64);
    },
  },
  {
    id: 'place-hotel',
    name: '호텔 호캉스 야경',
    category: 'place',
    badge: '호캉스',
    previewCss: 'linear-gradient(180deg, #0f172a 0%, #312e81 55%, #b45309 100%)',
    editableZones: [
      { key: 'hotel', label: '호캉스 체크인 배지', defaultValue: '🥂 시티뷰 호캉스 · 체크인 완료', maxLength: 26, x: 0.03, y: 0.04, w: 0.37, h: 0.085 },
    ],
    drawBackground: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#090d1f');
      grad.addColorStop(0.55, '#1e1b4b');
      grad.addColorStop(1, '#292524');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 한강/도시 야경 불빛 스카이라인
      for (let i = 0; i < 110; i++) {
        const lx = (((i * 157) % 1000) / 1000) * w;
        const ly = h * (0.45 + (((i * 263) % 1000) / 1000) * 0.35);
        ctx.fillStyle = i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#fb923c' : '#e0f2fe';
        ctx.globalAlpha = 0.55;
        ctx.fillRect(lx, ly, 4, 4);
      }
      ctx.globalAlpha = 1;

      // 통유리 커튼 프레임
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(0, 0, w * 0.08, h);
      ctx.fillRect(w * 0.92, 0, w * 0.08, h);

      // 따뜻한 호텔 룸 간접조명 글로우
      const warm = ctx.createRadialGradient(w * 0.88, h * 0.72, 10, w * 0.88, h * 0.72, w * 0.32);
      warm.addColorStop(0, 'rgba(251, 191, 36, 0.35)');
      warm.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = warm;
      ctx.fillRect(0, 0, w, h);
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      const hotel = getZoneValue('place-hotel', 'hotel', '🥂 시티뷰 호캉스 · 체크인 완료', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.37, h * 0.085, hotel, 'rgba(28,25,23,0.88)', '#fde68a', '#f59e0b');
    },
  },
  {
    id: 'place-camping',
    name: '캠핑장 불멍 밤하늘',
    category: 'place',
    badge: '캠핑',
    previewCss: 'linear-gradient(180deg, #020617 0%, #1e293b 55%, #ea580c 100%)',
    editableZones: [
      { key: 'camp', label: '캠핑 감성 문구', defaultValue: '⛺ 별 보며 불멍 힐링 중', maxLength: 24, x: 0.03, y: 0.04, w: 0.32, h: 0.085 },
    ],
    drawBackground: (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#020617');
      sky.addColorStop(0.6, '#0f172a');
      sky.addColorStop(1, '#1c1917');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // 쏟아지는 밤하늘 별
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 65; i++) {
        ctx.globalAlpha = 0.35 + (i % 5) * 0.13;
        ctx.beginPath();
        ctx.arc((((i * 193) % 1000) / 1000) * w, (((i * 271) % 1000) / 1000) * h * 0.55, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 소나무 숲 실루엣
      ctx.fillStyle = '#064e3b';
      for (let tx = 0; tx < w; tx += w * 0.11) {
        ctx.beginPath();
        ctx.moveTo(tx, h * 0.78);
        ctx.lineTo(tx + w * 0.055, h * 0.45);
        ctx.lineTo(tx + w * 0.11, h * 0.78);
        ctx.fill();
      }

      // 감성 전구 스트링
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.22);
      ctx.quadraticCurveTo(w * 0.5, h * 0.34, w, h * 0.2);
      ctx.stroke();

      for (let i = 1; i <= 7; i++) {
        const t = i / 8;
        const bx = w * t;
        const by = h * (0.22 + 4 * t * (1 - t) * 0.06);
        const g = ctx.createRadialGradient(bx, by, 1, bx, by, 16);
        g.addColorStop(0, '#fef08a');
        g.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, 16, 0, Math.PI * 2);
        ctx.fill();
      }

      // 하단 모닥불 불빛 글로우
      const fire = ctx.createRadialGradient(w * 0.5, h * 0.96, 10, w * 0.5, h * 0.96, w * 0.36);
      fire.addColorStop(0, 'rgba(253, 224, 71, 0.8)');
      fire.addColorStop(0.4, 'rgba(234, 88, 12, 0.45)');
      fire.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fire;
      ctx.fillRect(0, 0, w, h);
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      const camp = getZoneValue('place-camping', 'camp', '⛺ 별 보며 불멍 힐링 중', options);
      drawTopPillBadge(ctx, w * 0.03, h * 0.04, w * 0.32, h * 0.085, camp, 'rgba(15,23,42,0.86)', '#fef08a', '#f97316');
    },
  },

  // ═══════════════════════════════════════════════════════
  // 3. 방송 · 임팩트 짤 템플릿 (12종)
  // ═══════════════════════════════════════════════════════
  {
    id: 'meme-news',
    name: '긴급 뉴스 속보',
    category: 'meme',
    badge: '속보',
    previewCss: 'linear-gradient(180deg, #0f172a 0%, #1d4ed8 64%, #dc2626 65%, #dc2626 100%)',
    editableZones: [
      { key: 'liveBadge', label: '생방송 배지', defaultValue: 'LIVE', maxLength: 10, x: 0.035, y: 0.04, w: 0.13, h: 0.085 },
      { key: 'channel', label: '방송사 로고', defaultValue: 'NBS 24', maxLength: 12, x: 0.815, y: 0.04, w: 0.15, h: 0.085 },
      { key: 'tag', label: '속보 태그', defaultValue: '속 보', maxLength: 6, x: 0.035, y: 0.775, w: 0.2, h: 0.115 },
      { key: 'headline', label: '속보 헤드라인', defaultValue: '오늘도 레전드 표정 경신… 전국 네티즌 들썩', maxLength: 30, x: 0.235, y: 0.775, w: 0.73, h: 0.115 },
      { key: 'ticker', label: '하단 한줄 티커', defaultValue: '● 긴급 속보  실시간 포토부스 현장 연결 중  ● 레전드 짤 탄생 예고', maxLength: 48, x: 0.035, y: 0.89, w: 0.93, h: 0.072 },
    ],
    drawBackground: (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#09112b');
      bg.addColorStop(0.5, '#1e3a8a');
      bg.addColorStop(1, '#0f172a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.2)';
      ctx.lineWidth = Math.max(1.5, w * 0.002);
      const cx = w * 0.5;
      const cy = h * 0.45;
      const r = Math.min(w, h) * 0.38;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (r * i) / 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let x = 0; x < w; x += w / 10) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      ctx.restore();
    },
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
    previewCss: 'linear-gradient(180deg, #334155 0%, #1e293b 70%, #facc15 71%, #facc15 100%)',
    editableZones: [
      { key: 'program', label: '프로그램명', defaultValue: '● 인간극장 SPECIAL', maxLength: 20, x: 0.04, y: 0.04, w: 0.28, h: 0.08 },
      { key: 'speaker', label: '인터뷰 이름표', defaultValue: '익명의 제보자 / 퇴근 희망자', maxLength: 24, x: 0.04, y: 0.71, w: 0.38, h: 0.085 },
      { key: 'quote', label: '예능 자막 대사', defaultValue: '솔직히 집에 가고 싶습니다...', maxLength: 30, x: 0.05, y: 0.82, w: 0.9, h: 0.13 },
    ],
    drawBackground: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#334155');
      grad.addColorStop(0.5, '#1e293b');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const lights = [
        [0.18, 0.25, 0.16, 'rgba(251, 191, 36, 0.25)'],
        [0.82, 0.22, 0.18, 'rgba(56, 189, 248, 0.22)'],
        [0.75, 0.68, 0.14, 'rgba(244, 114, 182, 0.2)'],
      ] as const;
      for (const [lx, ly, lr, col] of lights) {
        const g = ctx.createRadialGradient(w * lx, h * ly, 0, w * lx, h * ly, Math.min(w, h) * lr);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(w * lx, h * ly, Math.min(w, h) * lr, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      ctx.save();
      const padX = w * 0.04;
      const topY = h * 0.04;

      const program = getZoneValue('meme-interview', 'program', '● 인간극장 SPECIAL', options);
      const speaker = getZoneValue('meme-interview', 'speaker', '익명의 제보자 / 퇴근 희망자', options);
      const rawQuote = getZoneValue('meme-interview', 'quote', '솔직히 집에 가고 싶습니다...', options);

      ctx.fillStyle = 'rgba(0,0,0,0.62)';
      ctx.beginPath();
      ctx.roundRect(padX, topY, w * 0.28, h * 0.08, 8);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.font = `900 ${Math.round(h * 0.036)}px Pretendard, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(program, padX + w * 0.016, topY + h * 0.041, w * 0.25);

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
    previewCss: 'linear-gradient(180deg, #451a03 0%, #b45309 45%, #ef4444 85%, #fde047 100%)',
    editableZones: [
      { key: 'bubble', label: '체념 말풍선', defaultValue: '괜찮아... 다 잘 될 거야...', maxLength: 24, x: 0.56, y: 0.08, w: 0.39, h: 0.16 },
    ],
    drawBackground: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#451a03');
      grad.addColorStop(0.5, '#9a3412');
      grad.addColorStop(1, '#ea580c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const flames = [0.08, 0.22, 0.36, 0.52, 0.68, 0.82, 0.94];
      flames.forEach((fx, idx) => {
        const baseW = w * (0.14 + (idx % 2) * 0.04);
        const topY = h * (0.14 + (idx % 3) * 0.11);
        const fGrad = ctx.createLinearGradient(0, topY, 0, h);
        fGrad.addColorStop(0, '#ef4444');
        fGrad.addColorStop(0.55, '#f97316');
        fGrad.addColorStop(1, '#fef08a');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.moveTo(w * fx - baseW, h);
        ctx.quadraticCurveTo(w * fx - baseW * 0.5, topY + h * 0.2, w * fx, topY);
        ctx.quadraticCurveTo(w * fx + baseW * 0.5, topY + h * 0.2, w * fx + baseW, h);
        ctx.closePath();
        ctx.fill();
      });
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      ctx.save();
      const glow = ctx.createLinearGradient(0, h * 0.72, 0, h);
      glow.addColorStop(0, 'rgba(234, 88, 12, 0)');
      glow.addColorStop(1, 'rgba(234, 88, 12, 0.45)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, h * 0.72, w, h * 0.28);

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
      const txt = getZoneValue('meme-this-is-fine', 'bubble', '괜찮아... 다 잘 될 거야...', options);
      ctx.fillText(txt, bx + bw / 2, by + bh / 2, bw - 20);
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
    id: 'meme-explosion',
    name: '폭발 이펙트',
    category: 'meme',
    badge: '임팩트',
    previewCss: 'radial-gradient(circle at 50% 55%, #fef08a 0%, #f97316 40%, #991b1b 75%, #1c1917 100%)',
    drawBackground: (ctx, w, h) => {
      const cx = w * 0.5;
      const cy = h * 0.56;
      const maxR = Math.max(w, h) * 0.85;

      const grad = ctx.createRadialGradient(cx, cy, maxR * 0.04, cx, cy, maxR);
      grad.addColorStop(0, '#fffbeb');
      grad.addColorStop(0.22, '#fde047');
      grad.addColorStop(0.45, '#f97316');
      grad.addColorStop(0.72, '#991b1b');
      grad.addColorStop(1, '#18181b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const puffs = [
        [0.5, 0.42, 0.28, 'rgba(254, 240, 138, 0.55)'],
        [0.32, 0.52, 0.24, 'rgba(251, 146, 60, 0.5)'],
        [0.68, 0.52, 0.24, 'rgba(251, 146, 60, 0.5)'],
        [0.24, 0.32, 0.22, 'rgba(185, 28, 28, 0.48)'],
        [0.76, 0.32, 0.22, 'rgba(185, 28, 28, 0.48)'],
      ] as const;

      ctx.save();
      for (const [px, py, pr, color] of puffs) {
        const g = ctx.createRadialGradient(w * px, h * py, 0, w * px, h * py, Math.min(w, h) * pr);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(w * px, h * py, Math.min(w, h) * pr, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#fef08a';
      for (let i = 0; i < 28; i++) {
        const angle = (i / 28) * Math.PI * 2;
        const dist = (0.28 + ((i * 37) % 100) / 220) * Math.min(w, h);
        const sx = cx + Math.cos(angle) * dist;
        const sy = cy + Math.sin(angle) * dist;
        const sr = Math.max(2, w * 0.004 * (1 + (i % 3) * 0.4));
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    id: 'meme-wanted',
    name: '지명수배 포스터',
    category: 'meme',
    badge: '수배',
    previewCss: 'linear-gradient(180deg, #d6b888 0%, #c29b61 100%)',
    editableZones: [
      { key: 'title', label: '수배 상단 타이틀', defaultValue: 'W A N T E D', maxLength: 18, x: 0.04, y: 0.035, w: 0.92, h: 0.17 },
      { key: 'bounty', label: '현상금 / 죄목 칸', defaultValue: '₩ 1,000,000,000 · 너무 귀여운 죄', maxLength: 32, x: 0.04, y: 0.79, w: 0.92, h: 0.175 },
    ],
    drawBackground: (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.1, w * 0.5, h * 0.5, w * 0.78);
      grad.addColorStop(0, '#efe1c1');
      grad.addColorStop(0.75, '#d6ba8a');
      grad.addColorStop(1, '#a9824f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
    drawForegroundOverlay: (ctx, w, h, options) => {
      ctx.save();
      const pad = Math.round(w * 0.03);
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = Math.max(4, w * 0.006);
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

      const title = getZoneValue('meme-wanted', 'title', 'W A N T E D', options);
      const bounty = getZoneValue('meme-wanted', 'bounty', '₩ 1,000,000,000 · 너무 귀여운 죄', options);

      ctx.fillStyle = 'rgba(239, 225, 193, 0.9)';
      ctx.fillRect(pad + 4, pad + 4, w - pad * 2 - 8, h * 0.17);
      ctx.fillStyle = '#451a03';
      ctx.font = `900 ${Math.round(h * 0.105)}px Georgia, Pretendard, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, w * 0.5, pad + h * 0.095, w - pad * 4);

      const footH = h * 0.17;
      ctx.fillStyle = 'rgba(239, 225, 193, 0.92)';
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
    previewCss: 'radial-gradient(circle at 50% 45%, #fef9c3 0%, #bae6fd 55%, #60a5fa 100%)',
    drawBackground: (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(0.55, '#bae6fd');
      sky.addColorStop(1, '#fef9c3');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.42;
      const maxR = Math.hypot(w, h) * 0.7;
      ctx.save();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 249, 195, 0.35)' : 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, maxR, a, a + Math.PI / 16);
        ctx.closePath();
        ctx.fill();
      }

      const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.45);
      halo.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      halo.addColorStop(0.5, 'rgba(254, 240, 138, 0.55)');
      halo.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      const clouds = [
        [0.12, 0.94, 0.18],
        [0.32, 0.98, 0.22],
        [0.54, 0.96, 0.2],
        [0.76, 0.98, 0.22],
        [0.92, 0.93, 0.18],
      ];
      for (const [qx, qy, qr] of clouds) {
        ctx.beginPath();
        ctx.arc(w * qx, h * qy, Math.min(w, h) * qr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    id: 'meme-boss',
    name: '게임 보스 등장',
    category: 'meme',
    badge: '게임',
    previewCss: 'linear-gradient(180deg, #450a0a 0%, #18181b 50%, #7f1d1d 100%)',
    editableZones: [
      { key: 'bossName', label: '보스 이름 · HP바', defaultValue: 'Lv.99 최종보스 · 월요일의 지배자', maxLength: 30, x: 0.04, y: 0.04, w: 0.92, h: 0.145 },
      { key: 'warning', label: '하단 경고 바', defaultValue: '▲ WARNING !  CHALLENGER APPROACHING  ▲', maxLength: 40, x: 0.02, y: 0.91, w: 0.96, h: 0.085 },
    ],
    drawBackground: (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      grad.addColorStop(0, '#7f1d1d');
      grad.addColorStop(0.55, '#18181b');
      grad.addColorStop(1, '#09090b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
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
    previewCss: 'linear-gradient(135deg, #450a0a 0%, #991b1b 50%, #fbbf24 100%)',
    editableZones: [
      { key: 'logo', label: '배경 포토월 문구', defaultValue: '★ VIP AWARDS', maxLength: 16, x: 0.25, y: 0.06, w: 0.5, h: 0.12 },
    ],
    drawBackground: (ctx, w, h, options) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#2a0808');
      grad.addColorStop(0.65, '#7f1d1d');
      grad.addColorStop(1, '#450a0a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const logo = getZoneValue('meme-redcarpet', 'logo', '★ VIP AWARDS', options);
      ctx.save();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
      ctx.font = `900 ${Math.round(w * 0.034)}px Georgia, Pretendard, serif`;
      ctx.textAlign = 'center';
      const stepX = w * 0.26;
      const stepY = h * 0.16;
      for (let row = 0; row * stepY < h + stepY; row++) {
        const shift = row % 2 === 0 ? 0 : stepX * 0.5;
        for (let col = -1; col * stepX < w + stepX; col++) {
          ctx.fillText(logo, col * stepX + shift, row * stepY);
        }
      }

      const flashes = [
        [0.14, 0.2, 0.14],
        [0.86, 0.18, 0.16],
        [0.22, 0.72, 0.1],
        [0.84, 0.68, 0.12],
      ];
      for (const [fx, fy, fr] of flashes) {
        const g = ctx.createRadialGradient(w * fx, h * fy, 0, w * fx, h * fy, Math.min(w, h) * fr);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        g.addColorStop(0.35, 'rgba(254, 240, 138, 0.45)');
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(w * fx, h * fy, Math.min(w, h) * fr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    id: 'meme-space',
    name: '우주 뇌정지',
    category: 'meme',
    badge: '멍때림',
    previewCss: 'radial-gradient(circle at 30% 30%, #312e81 0%, #0f172a 55%, #020617 100%)',
    drawBackground: (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w * 0.3, h * 0.3, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
      grad.addColorStop(0, '#312e81');
      grad.addColorStop(0.45, '#1e1b4b');
      grad.addColorStop(1, '#020617');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const nebula = ctx.createRadialGradient(w * 0.78, h * 0.32, 0, w * 0.78, h * 0.32, w * 0.35);
      nebula.addColorStop(0, 'rgba(192, 132, 252, 0.35)');
      nebula.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = nebula;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      const px = w * 0.82;
      const py = h * 0.25;
      const pr = Math.min(w, h) * 0.085;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.8)';
      ctx.lineWidth = Math.max(3, pr * 0.14);
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.9, pr * 0.45, -0.3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 65; i++) {
        const sx = (((i * 197) % 1000) / 1000) * w;
        const sy = (((i * 353) % 1000) / 1000) * h;
        const sr = i % 5 === 0 ? 2.5 : 1.3;
        ctx.globalAlpha = 0.4 + (i % 6) * 0.1;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    id: 'meme-win98',
    name: '윈도우 98 PC',
    category: 'meme',
    badge: '레트로',
    previewCss: 'linear-gradient(180deg, #000080 0%, #000080 18%, #008080 19%, #008080 100%)',
    editableZones: [
      { key: 'windowTitle', label: '창 제목 타이틀바', defaultValue: '포토부스98.exe - [실시간 촬영]', maxLength: 30, x: 0.015, y: 0.01, w: 0.82, h: 0.08 },
      { key: 'statusBar', label: '하단 상태바 문구', defaultValue: '준비 완료 | AI 누끼 드라이버 정상 작동 중', maxLength: 36, x: 0.015, y: 0.925, w: 0.97, h: 0.068 },
    ],
    drawBackground: (ctx, w, h) => {
      ctx.fillStyle = '#008080';
      ctx.fillRect(0, 0, w, h);
    },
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
