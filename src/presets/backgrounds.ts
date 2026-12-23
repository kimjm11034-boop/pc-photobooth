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

/** 프리셋 영역의 현재 텍스트 값을 반환합니다 (미입력 시 기본값, 빈 문자열 허용 여부는 호출부 제어). */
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
  // ── 단색 스튜디오 (6종) ──────────────────────────────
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

  // ── 상황별 짤 템플릿 (12종) ──────────────────────────────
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

      // 상단 좌측 LIVE 배지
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

      // 상단 우측 방송사 로고
      const chW = w * 0.15;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.fillRect(w - padX - chW, topY, chW, topH);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `800 ${Math.round(topH * 0.45)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(channelText, w - padX - chW * 0.5, topY + topH * 0.53, chW - 10);

      // 하단 속보 자막 바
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

  // ── 사용자 직접 업로드 / 붙여넣기 ──────────────────────────────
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
