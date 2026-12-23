import type { BackgroundPreset } from '../types/photobooth';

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
    supportsMemeText: true,
    memeTextLabel: '속보 헤드라인 자막',
    memeTextPlaceholder: '오늘도 레전드 표정 경신… 전국 네티즌 들썩',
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
      const pad = w * 0.035;
      const liveH = Math.max(24, h * 0.072);
      const liveW = liveH * 2.55;

      ctx.fillStyle = '#dc2626';
      ctx.fillRect(pad, pad, liveW, liveH);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(pad + liveH * 0.42, pad + liveH * 0.5, liveH * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `900 ${Math.round(liveH * 0.54)}px Pretendard, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('LIVE', pad + liveH * 0.78, pad + liveH * 0.53);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillRect(w - pad - liveW * 1.15, pad, liveW * 1.15, liveH);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `800 ${Math.round(liveH * 0.46)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('NBS 24', w - pad - liveW * 0.575, pad + liveH * 0.53);

      const barH = h * 0.185;
      const barY = h - barH - h * 0.04;
      const tagW = w * 0.2;

      ctx.fillStyle = '#dc2626';
      ctx.fillRect(pad, barY, tagW, barH * 0.62);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(barH * 0.34)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('속 보', pad + tagW / 2, barY + barH * 0.32);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.fillRect(pad + tagW, barY, w - pad * 2 - tagW, barH * 0.62);
      ctx.fillStyle = '#0f172a';
      ctx.font = `900 ${Math.round(barH * 0.3)}px Pretendard, sans-serif`;
      ctx.textAlign = 'left';
      const headline = options?.memeText?.trim() || '오늘도 레전드 표정 경신… 전국 네티즌 들썩';
      ctx.fillText(headline.slice(0, 26), pad + tagW + w * 0.025, barY + barH * 0.33);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(pad, barY + barH * 0.62, w - pad * 2, barH * 0.38);
      ctx.fillStyle = '#facc15';
      ctx.font = `700 ${Math.round(barH * 0.2)}px Pretendard, sans-serif`;
      ctx.fillText(
        '● 긴급 속보  실시간 포토부스 현장 연결 중  ● 기상 특보: 레전드 짤 탄생 예고',
        pad + w * 0.02,
        barY + barH * 0.82
      );
      ctx.restore();
    },
  },
  {
    id: 'meme-interview',
    name: '예능·다큐 인터뷰',
    category: 'meme',
    badge: '예능',
    previewCss: 'linear-gradient(180deg, #334155 0%, #1e293b 70%, #facc15 71%, #facc15 100%)',
    supportsMemeText: true,
    memeTextLabel: '인터뷰 자막 대사',
    memeTextPlaceholder: '솔직히 집에 가고 싶습니다...',
    drawBackground: (ctx, w, h) => {
      // 흐릿한 방송 인터뷰 스튜디오 배경
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#334155');
      grad.addColorStop(0.5, '#1e293b');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 따뜻한 보케 조명 원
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
      const pad = w * 0.04;
      // 좌측 상단 프로그램 타이틀 태그
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath();
      ctx.roundRect(pad, pad, w * 0.26, h * 0.075, 8);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.font = `900 ${Math.round(h * 0.036)}px Pretendard, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('● 인간극장 SPECIAL', pad + w * 0.018, pad + h * 0.038);

      // 하단 좌측 이름표
      const nameY = h * 0.72;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.roundRect(pad, nameY, w * 0.34, h * 0.08, 6);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(pad, nameY, 6, h * 0.08);
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(h * 0.034)}px Pretendard, sans-serif`;
      ctx.fillText('익명의 제보자 / 퇴근 희망자', pad + 16, nameY + h * 0.041);

      // 하단 중앙 예능 자막 (굵은 외곽선 + 노란 강조 텍스트)
      const quote = `"${options?.memeText?.trim() || '솔직히 집에 가고 싶습니다...'}"`;
      ctx.font = `900 ${Math.round(h * 0.068)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = Math.max(6, Math.round(h * 0.014));
      ctx.strokeStyle = '#09090b';
      ctx.lineJoin = 'round';
      ctx.strokeText(quote, w * 0.5, h * 0.885, w * 0.9);
      ctx.fillStyle = '#fef08a';
      ctx.fillText(quote, w * 0.5, h * 0.885, w * 0.9);
      ctx.restore();
    },
  },
  {
    id: 'meme-this-is-fine',
    name: '불타는 야근(괜찮아)',
    category: 'meme',
    badge: '직장인',
    previewCss: 'linear-gradient(180deg, #451a03 0%, #b45309 45%, #ef4444 85%, #fde047 100%)',
    supportsMemeText: true,
    memeTextLabel: '체념 한마디',
    memeTextPlaceholder: '괜찮아... 다 잘 될 거야...',
    drawBackground: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#451a03');
      grad.addColorStop(0.5, '#9a3412');
      grad.addColorStop(1, '#ea580c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 뒤에서 타오르는 거대한 불꽃 실루엣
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
      // 하단 연기/불빛 글로우
      const glow = ctx.createLinearGradient(0, h * 0.72, 0, h);
      glow.addColorStop(0, 'rgba(234, 88, 12, 0)');
      glow.addColorStop(1, 'rgba(234, 88, 12, 0.45)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, h * 0.72, w, h * 0.28);

      // 만화 말풍선
      const bx = w * 0.56;
      const by = h * 0.08;
      const bw = w * 0.39;
      const bh = h * 0.15;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = Math.max(3, w * 0.004);
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#18181b';
      ctx.font = `900 ${Math.round(bh * 0.34)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const txt = options?.memeText?.trim() || '괜찮아... 다 잘 될 거야...';
      ctx.fillText(txt.slice(0, 20), bx + bw / 2, by + bh / 2, bw - 20);
      ctx.restore();
    },
  },
  {
    id: 'meme-manga',
    name: '만화 집중선 (충격)',
    category: 'meme',
    badge: '충격',
    previewCss: 'repeating-conic-gradient(from 0deg, #ffffff 0deg 6deg, #18181b 6deg 9deg)',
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
    drawForegroundOverlay: (ctx, w, h) => {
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
    supportsMemeText: true,
    memeTextLabel: '현상금 / 죄목 문구',
    memeTextPlaceholder: '₩ 1,000,000,000 · 너무 귀여운 죄',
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

      // 상단 WANTED 배너
      ctx.fillStyle = 'rgba(239, 225, 193, 0.9)';
      ctx.fillRect(pad + 4, pad + 4, w - pad * 2 - 8, h * 0.17);
      ctx.fillStyle = '#451a03';
      ctx.font = `900 ${Math.round(h * 0.11)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('W A N T E D', w * 0.5, pad + h * 0.095);

      // 하단 현상금 배너
      const footH = h * 0.17;
      ctx.fillStyle = 'rgba(239, 225, 193, 0.92)';
      ctx.fillRect(pad + 4, h - pad - footH - 4, w - pad * 2 - 8, footH);
      ctx.fillStyle = '#7c2d12';
      ctx.font = `900 ${Math.round(h * 0.046)}px Pretendard, Georgia, serif`;
      const bounty = options?.memeText?.trim() || '₩ 1,000,000,000 · 너무 귀여운 죄';
      ctx.fillText(bounty.slice(0, 28), w * 0.5, h - pad - footH * 0.5, w - pad * 4);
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

      // 성스러운 황금 빛줄기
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

      // 중심 후광 글로우
      const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.45);
      halo.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      halo.addColorStop(0.5, 'rgba(254, 240, 138, 0.55)');
      halo.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      // 하단 몽글 구름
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
    supportsMemeText: true,
    memeTextLabel: '보스 이름 / 타이틀',
    memeTextPlaceholder: 'Lv.99 최종보스 · 월요일의 지배자',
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
      // 상단 보스 HP바
      ctx.fillStyle = 'rgba(9, 9, 11, 0.82)';
      ctx.fillRect(pad, pad, w - pad * 2, h * 0.14);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(pad, pad, w - pad * 2, h * 0.14);

      ctx.fillStyle = '#fca5a5';
      ctx.font = `900 ${Math.round(h * 0.036)}px Pretendard, monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const bossName = options?.memeText?.trim() || 'Lv.99 최종보스 · 월요일의 지배자';
      ctx.fillText(bossName.slice(0, 28), pad + 14, pad + h * 0.045);

      // 빨간 체력 게이지
      const barX = pad + 14;
      const barY = pad + h * 0.082;
      const barW = w - pad * 2 - 28;
      const barH = h * 0.036;
      ctx.fillStyle = '#27272a';
      ctx.fillRect(barX, barY, barW, barH);
      const hpGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      hpGrad.addColorStop(0, '#dc2626');
      hpGrad.addColorStop(1, '#f97316');
      ctx.fillStyle = hpGrad;
      ctx.fillRect(barX, barY, barW * 0.88, barH);

      // 하단 경고 스트라이프
      ctx.fillStyle = 'rgba(220, 38, 38, 0.88)';
      ctx.fillRect(0, h - h * 0.085, w, h * 0.085);
      ctx.fillStyle = '#fef08a';
      ctx.font = `900 ${Math.round(h * 0.038)}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('▲ WARNING !  CHALLENGER APPROACHING  ▲', w * 0.5, h - h * 0.042);
      ctx.restore();
    },
  },
  {
    id: 'meme-redcarpet',
    name: '시상식 레드카펫',
    category: 'meme',
    badge: '셀럽',
    previewCss: 'linear-gradient(135deg, #450a0a 0%, #991b1b 50%, #fbbf24 100%)',
    drawBackground: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#2a0808');
      grad.addColorStop(0.65, '#7f1d1d');
      grad.addColorStop(1, '#450a0a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 포토월 반복 로고 패턴
      ctx.save();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.2)';
      ctx.font = `900 ${Math.round(w * 0.034)}px Georgia, serif`;
      ctx.textAlign = 'center';
      const stepX = w * 0.24;
      const stepY = h * 0.16;
      for (let row = 0; row * stepY < h + stepY; row++) {
        const shift = row % 2 === 0 ? 0 : stepX * 0.5;
        for (let col = -1; col * stepX < w + stepX; col++) {
          ctx.fillText('★ VIP AWARDS', col * stepX + shift, row * stepY);
        }
      }

      // 카메라 플래시 빛망울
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

      // 성운 글로우
      const nebula = ctx.createRadialGradient(w * 0.78, h * 0.32, 0, w * 0.78, h * 0.32, w * 0.35);
      nebula.addColorStop(0, 'rgba(192, 132, 252, 0.35)');
      nebula.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = nebula;
      ctx.fillRect(0, 0, w, h);

      // 토성 고리 행성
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

      // 별빛
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 65; i++) {
        const sx = ((i * 197) % 1000) / 1000 * w;
        const sy = ((i * 353) % 1000) / 1000 * h;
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
    drawBackground: (ctx, w, h) => {
      ctx.fillStyle = '#008080';
      ctx.fillRect(0, 0, w, h);
    },
    drawForegroundOverlay: (ctx, w, h) => {
      ctx.save();
      const border = Math.max(6, Math.round(w * 0.014));
      const titleH = Math.max(26, Math.round(h * 0.075));
      const statusH = Math.max(20, Math.round(h * 0.055));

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
      ctx.fillText('포토부스98.exe - [실시간 촬영]', border * 2, border * 0.6 + (titleH - border * 0.4) / 2);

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
      ctx.fillText('준비 완료 | AI 누끼 드라이버 정상 작동 중', border * 2, h - statusH / 2 - border * 0.3);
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
