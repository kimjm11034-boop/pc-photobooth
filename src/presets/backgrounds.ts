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
  // ── 단색 스튜디오 ──────────────────────────────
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

  // ── 그라데이션 & 네온 ──────────────────────────────
  {
    id: 'grad-cyberpunk',
    name: '네온 사이버펑크',
    category: 'gradient',
    badge: 'HOT',
    previewCss: 'linear-gradient(135deg, #0f0524 0%, #581c87 48%, #db2777 82%, #06b6d4 100%)',
    drawBackground: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#09021a');
      grad.addColorStop(0.45, '#3b0764');
      grad.addColorStop(0.75, '#be185d');
      grad.addColorStop(1, '#0891b2');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 레트로 선(태양)
      const sunY = h * 0.48;
      const sunR = Math.min(w, h) * 0.27;
      const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
      sunGrad.addColorStop(0, '#fde047');
      sunGrad.addColorStop(0.5, '#f43f5e');
      sunGrad.addColorStop(1, '#a855f7');
      ctx.save();
      ctx.beginPath();
      ctx.arc(w * 0.5, sunY, sunR, 0, Math.PI * 2);
      ctx.fillStyle = sunGrad;
      ctx.fill();
      ctx.restore();

      // 원근감 네온 그리드 바닥
      const horizonY = h * 0.62;
      ctx.save();
      ctx.fillStyle = 'rgba(9, 2, 26, 0.72)';
      ctx.fillRect(0, horizonY, w, h - horizonY);

      ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
      ctx.lineWidth = Math.max(1.5, w * 0.002);

      // 가로선
      for (let i = 0; i <= 7; i++) {
        const t = Math.pow(i / 7, 1.7);
        const y = horizonY + t * (h - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // 세로 원근선
      const vanishX = w * 0.5;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(vanishX + i * (w * 0.03), horizonY);
        ctx.lineTo(vanishX + i * (w * 0.16), h);
        ctx.stroke();
      }
      ctx.restore();
    },
  },
  {
    id: 'grad-sunset',
    name: '피치 선셋',
    category: 'gradient',
    previewCss: 'linear-gradient(135deg, #fb7185 0%, #fbbf24 55%, #a78bfa 100%)',
    drawBackground: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#f43f5e');
      grad.addColorStop(0.5, '#fb923c');
      grad.addColorStop(0.8, '#fde047');
      grad.addColorStop(1, '#c084fc');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'grad-aurora',
    name: '오로라 드림',
    category: 'gradient',
    previewCss: 'linear-gradient(135deg, #064e3b 0%, #0d9488 45%, #6366f1 100%)',
    drawBackground: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#022c22');
      grad.addColorStop(0.4, '#0f766e');
      grad.addColorStop(0.75, '#4f46e5');
      grad.addColorStop(1, '#7e22ce');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 오로라 글로우
      const glow = ctx.createRadialGradient(w * 0.25, h * 0.25, 10, w * 0.25, h * 0.25, w * 0.65);
      glow.addColorStop(0, 'rgba(52, 211, 153, 0.45)');
      glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'grad-y2k-chrome',
    name: 'Y2K 메탈릭',
    category: 'gradient',
    previewCss: 'linear-gradient(135deg, #dbeafe 0%, #a5b4fc 35%, #f5d0fe 70%, #67e8f9 100%)',
    drawBackground: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#e0e7ff');
      grad.addColorStop(0.32, '#818cf8');
      grad.addColorStop(0.65, '#f0abfc');
      grad.addColorStop(1, '#67e8f9');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 반짝이 별 장식
      const stars = [
        [0.14, 0.18, 0.032],
        [0.86, 0.22, 0.04],
        [0.2, 0.78, 0.025],
        [0.82, 0.72, 0.028],
      ];
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      for (const [sx, sy, sr] of stars) {
        const cx = w * sx;
        const cy = h * sy;
        const r = Math.min(w, h) * sr;
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.quadraticCurveTo(cx, cy, cx + r, cy);
        ctx.quadraticCurveTo(cx, cy, cx, cy + r);
        ctx.quadraticCurveTo(cx, cy, cx - r, cy);
        ctx.quadraticCurveTo(cx, cy, cx, cy - r);
        ctx.fill();
      }
      ctx.restore();
    },
  },

  // ── 레트로 / 밈(짤) 템플릿 ──────────────────────────────
  {
    id: 'meme-news',
    name: '뉴스 속보',
    category: 'meme',
    badge: '짤',
    previewCss: 'linear-gradient(180deg, #0f172a 0%, #1d4ed8 65%, #dc2626 66%, #dc2626 100%)',
    drawBackground: (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#09112b');
      bg.addColorStop(0.5, '#1e3a8a');
      bg.addColorStop(1, '#0f172a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 방송국 지구본 그리드 패턴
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

      // 상단 좌측 LIVE 배지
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

      // 상단 우측 방송사 로고
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fillRect(w - pad - liveW * 1.15, pad, liveW * 1.15, liveH);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `800 ${Math.round(liveH * 0.46)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('NBS 24', w - pad - liveW * 0.575, pad + liveH * 0.53);

      // 하단 속보 자막 바
      const barH = h * 0.185;
      const barY = h - barH - h * 0.04;
      const tagW = w * 0.2;

      // 빨간 [속보] 태그
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(pad, barY, tagW, barH * 0.62);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(barH * 0.34)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('속 보', pad + tagW / 2, barY + barH * 0.32);

      // 메인 헤드라인 바
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.fillRect(pad + tagW, barY, w - pad * 2 - tagW, barH * 0.62);
      ctx.fillStyle = '#0f172a';
      ctx.font = `900 ${Math.round(barH * 0.3)}px Pretendard, sans-serif`;
      ctx.textAlign = 'left';
      const headline = options?.memeText?.trim() || '오늘도 레전드 표정 경신… 전국 네티즌 들썩';
      ctx.fillText(headline.slice(0, 26), pad + tagW + w * 0.025, barY + barH * 0.33);

      // 하단 티커 바
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(pad, barY + barH * 0.62, w - pad * 2, barH * 0.38);
      ctx.fillStyle = '#facc15';
      ctx.font = `700 ${Math.round(barH * 0.2)}px Pretendard, sans-serif`;
      ctx.fillText(
        '● 긴급 속보  AI 누끼 포토부스 실시간 현장 연결 중  ● 기상 특보: 미모 경보 발령',
        pad + w * 0.02,
        barY + barH * 0.82
      );

      ctx.restore();
    },
  },
  {
    id: 'meme-manga',
    name: '만화 집중선',
    category: 'meme',
    badge: '짤',
    previewCss:
      'repeating-conic-gradient(from 0deg, #ffffff 0deg 6deg, #18181b 6deg 9deg)',
    drawBackground: (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.65, '#f4f4f5');
      grad.addColorStop(1, '#d4d4d8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 배경 집중선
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
      // 테두리 쪽에만 전경 집중선 일부 강조
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.hypot(w, h) * 0.75;
      const innerR = Math.min(w, h) * 0.45;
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
    badge: '짤',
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

      // 화염 충격파 구름
      const puffs = [
        [0.5, 0.42, 0.28, 'rgba(254, 240, 138, 0.55)'],
        [0.32, 0.52, 0.24, 'rgba(251, 146, 60, 0.5)'],
        [0.68, 0.52, 0.24, 'rgba(251, 146, 60, 0.5)'],
        [0.24, 0.32, 0.22, 'rgba(185, 28, 28, 0.48)'],
        [0.76, 0.32, 0.22, 'rgba(185, 28, 28, 0.48)'],
        [0.5, 0.22, 0.25, 'rgba(234, 88, 12, 0.42)'],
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

      // 튀는 불꽃 입자
      ctx.fillStyle = '#fef08a';
      for (let i = 0; i < 28; i++) {
        const angle = (i / 28) * Math.PI * 2;
        const dist = (0.28 + ((i * 37) % 100) / 220) * Math.min(w, h);
        const sx = cx + Math.cos(angle) * dist;
        const sy = cy + Math.sin(angle) * dist;
        const sr = Math.max(2, (w * 0.004) * (1 + (i % 3) * 0.4));
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    id: 'meme-win98',
    name: '윈도우 98',
    category: 'meme',
    badge: '레트로',
    previewCss: 'linear-gradient(180deg, #000080 0%, #000080 18%, #008080 19%, #008080 100%)',
    drawBackground: (ctx, w, h) => {
      ctx.fillStyle = '#008080';
      ctx.fillRect(0, 0, w, h);

      // 레트로 구름 격자 포인트
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      const step = Math.max(16, Math.round(w / 24));
      for (let y = step; y < h; y += step * 2) {
        for (let x = step; x < w; x += step * 2) {
          ctx.fillRect(x, y, 3, 3);
        }
      }
      ctx.restore();
    },
    drawForegroundOverlay: (ctx, w, h) => {
      ctx.save();
      const border = Math.max(6, Math.round(w * 0.014));
      const titleH = Math.max(26, Math.round(h * 0.075));
      const statusH = Math.max(20, Math.round(h * 0.055));

      // 외곽 회색 프레임 (상/하/좌/우)
      ctx.fillStyle = '#c0c0c0';
      ctx.fillRect(0, 0, w, titleH + border);
      ctx.fillRect(0, h - statusH - border, w, statusH + border);
      ctx.fillRect(0, 0, border, h);
      ctx.fillRect(w - border, 0, border, h);

      // 파란 타이틀바 그라데이션
      const titleGrad = ctx.createLinearGradient(border, 0, w - border, 0);
      titleGrad.addColorStop(0, '#000080');
      titleGrad.addColorStop(1, '#1084d0');
      ctx.fillStyle = titleGrad;
      ctx.fillRect(border, border * 0.6, w - border * 2, titleH - border * 0.4);

      // 타이틀 텍스트
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.round(titleH * 0.46)}px "Malgun Gothic", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('포토부스98.exe - [실시간 촬영]', border * 2, border * 0.6 + (titleH - border * 0.4) / 2);

      // 우측 창 컨트롤 버튼 3개 (_ □ X)
      const btnSize = Math.round(titleH * 0.65);
      const btnY = border * 0.6 + (titleH - border * 0.4 - btnSize) / 2;
      const labels = ['_', '□', '×'];
      labels.forEach((lbl, idx) => {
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

      // 하단 상태바
      ctx.fillStyle = '#000000';
      ctx.font = `600 ${Math.round(statusH * 0.46)}px "Malgun Gothic", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText('준비 완료 | AI 누끼 드라이버 정상 작동 중', border * 2, h - statusH / 2 - border * 0.3);

      // 3D 베벨 선
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(1, h - 1);
      ctx.lineTo(1, 1);
      ctx.lineTo(w - 1, 1);
      ctx.stroke();

      ctx.strokeStyle = '#404040';
      ctx.beginPath();
      ctx.moveTo(w - 1, 1);
      ctx.lineTo(w - 1, h - 1);
      ctx.lineTo(1, h - 1);
      ctx.stroke();

      ctx.restore();
    },
  },

  // ── 사용자 직접 업로드 ──────────────────────────────
  {
    id: 'custom-upload',
    name: '내 이미지 업로드',
    category: 'custom',
    badge: '직접',
    previewCss:
      'repeating-conic-gradient(#3f3f46 0% 25%, #27272a 0% 50%) 50% / 14px 14px',
    drawBackground: (ctx, w, h, options) => {
      if (options?.customImage && options.customImage.complete && options.customImage.naturalWidth > 0) {
        drawImageCover(ctx, options.customImage, 0, 0, w, h);
      } else {
        drawStudioSolid(ctx, w, h, '#27272a', '#18181b');
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.font = `600 ${Math.round(Math.min(w, h) * 0.045)}px Pretendard, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('배경 이미지를 업로드해 주세요', w / 2, h / 2);
        ctx.restore();
      }
    },
  },
];

export function getBackgroundPreset(id: string): BackgroundPreset {
  return BACKGROUND_PRESETS.find((preset) => preset.id === id) ?? BACKGROUND_PRESETS[0];
}
