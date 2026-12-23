import type { FramePreset } from '../types/photobooth';

export const FRAME_PRESETS: FramePreset[] = [
  // ── 클래식 ──────────────────────────────
  {
    id: 'classic-black',
    name: '클래식 블랙',
    category: 'classic',
    previewCss: '#111113',
    textColor: '#fafafa',
    subTextColor: '#a1a1aa',
    fontFamily: '"Pretendard Variable", Pretendard, sans-serif',
    slotStrokeColor: 'rgba(255,255,255,0.08)',
    slotStrokeWidth: 2,
    drawFrameBackground: (ctx, w, h) => {
      ctx.fillStyle = '#111113';
      ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'classic-white',
    name: '클래식 화이트',
    category: 'classic',
    previewCss: '#fafaf9',
    textColor: '#18181b',
    subTextColor: '#71717a',
    fontFamily: '"Pretendard Variable", Pretendard, sans-serif',
    slotStrokeColor: 'rgba(24,24,27,0.1)',
    slotStrokeWidth: 2,
    drawFrameBackground: (ctx, w, h) => {
      ctx.fillStyle = '#fafaf9';
      ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'film-roll',
    name: '필름 롤',
    category: 'classic',
    previewCss:
      'linear-gradient(90deg, #18181b 0%, #18181b 15%, #27272a 15%, #27272a 85%, #18181b 85%)',
    textColor: '#fbbf24',
    subTextColor: '#d97706',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    slotStrokeColor: 'rgba(251, 191, 36, 0.25)',
    slotStrokeWidth: 2,
    drawFrameBackground: (ctx, w, h) => {
      ctx.fillStyle = '#141312';
      ctx.fillRect(0, 0, w, h);

      // 미세한 필름 레일 라인
      ctx.fillStyle = '#1f1d1b';
      ctx.fillRect(48, 0, w - 96, h);

      // 양쪽 필름 스프로킷 구멍
      const holeW = 24;
      const holeH = 34;
      const step = 64;
      const leftX = 14;
      const rightX = w - 14 - holeW;

      ctx.fillStyle = '#fafaf9';
      for (let y = 26; y < h - 26; y += step) {
        ctx.beginPath();
        ctx.roundRect(leftX, y, holeW, holeH, 6);
        ctx.fill();

        ctx.beginPath();
        ctx.roundRect(rightX, y, holeW, holeH, 6);
        ctx.fill();
      }
    },
    drawFrameOverlay: (ctx, w, _h) => {
      ctx.save();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.58)';
      ctx.font = '700 18px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('KODAK 400TX  ▲  35MM', 64, 42);
      ctx.textAlign = 'right';
      ctx.fillText('FRAME 01A', w - 64, 42);
      ctx.restore();
    },
  },

  // ── 패턴 / 감성 ──────────────────────────────
  {
    id: 'pastel-gradient',
    name: '파스텔 그라데이션',
    category: 'pattern',
    previewCss: 'linear-gradient(135deg, #fbcfe8 0%, #ddd6fe 50%, #bae6fd 100%)',
    textColor: '#3b0764',
    subTextColor: '#6b21a8',
    fontFamily: '"Pretendard Variable", Pretendard, sans-serif',
    slotStrokeColor: 'rgba(255,255,255,0.85)',
    slotStrokeWidth: 4,
    drawFrameBackground: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#fbcfe8');
      grad.addColorStop(0.5, '#ddd6fe');
      grad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'gingham-check',
    name: '체크무늬 피크닉',
    category: 'pattern',
    previewCss:
      'repeating-linear-gradient(90deg, rgba(244,114,182,0.22) 0 12px, transparent 12px 24px), repeating-linear-gradient(0deg, rgba(244,114,182,0.22) 0 12px, #fff1f2 12px 24px)',
    textColor: '#881337',
    subTextColor: '#be123c',
    fontFamily: '"Pretendard Variable", Pretendard, sans-serif',
    slotStrokeColor: '#ffffff',
    slotStrokeWidth: 6,
    drawFrameBackground: (ctx, w, h) => {
      ctx.fillStyle = '#fff1f2';
      ctx.fillRect(0, 0, w, h);

      const cell = 44;
      ctx.fillStyle = 'rgba(244, 114, 182, 0.22)';
      for (let x = 0; x < w; x += cell * 2) {
        ctx.fillRect(x, 0, cell, h);
      }
      for (let y = 0; y < h; y += cell * 2) {
        ctx.fillRect(0, y, w, cell);
      }
    },
  },
  {
    id: 'polka-dot',
    name: '도트 패턴',
    category: 'pattern',
    previewCss: 'radial-gradient(#38bdf8 22%, #f0f9ff 23%) 0 0 / 16px 16px',
    textColor: '#0c4a6e',
    subTextColor: '#0369a1',
    fontFamily: '"Pretendard Variable", Pretendard, sans-serif',
    slotStrokeColor: '#ffffff',
    slotStrokeWidth: 6,
    drawFrameBackground: (ctx, w, h) => {
      ctx.fillStyle = '#f0f9ff';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
      const step = 52;
      for (let row = 0; row * step < h + step; row++) {
        const offsetX = row % 2 === 0 ? 0 : step / 2;
        for (let col = -1; col * step < w + step; col++) {
          ctx.beginPath();
          ctx.arc(col * step + offsetX, row * step, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
  },

  // ── 레트로 / 스페셜 ──────────────────────────────
  {
    id: 'y2k-chrome',
    name: 'Y2K 사이버',
    category: 'retro',
    previewCss: 'linear-gradient(135deg, #09090b 0%, #312e81 45%, #ec4899 100%)',
    textColor: '#f5d0fe',
    subTextColor: '#67e8f9',
    fontFamily: '"Pretendard Variable", Pretendard, sans-serif',
    slotStrokeColor: '#67e8f9',
    slotStrokeWidth: 4,
    drawFrameBackground: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#09090b');
      grad.addColorStop(0.45, '#1e1b4b');
      grad.addColorStop(0.8, '#831843');
      grad.addColorStop(1, '#0e7490');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 얇은 사이버 그리드
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.12)';
      ctx.lineWidth = 1.5;
      for (let x = 0; x < w; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 60) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    },
    drawFrameOverlay: (ctx, w, h) => {
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.65)';
      ctx.lineWidth = 4;
      ctx.strokeRect(20, 20, w - 40, h - 40);

      // 반짝이 장식
      ctx.fillStyle = '#67e8f9';
      ctx.font = '700 24px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('✦ Y2K PHOTOBOOTH.EXE', 44, 48);
      ctx.textAlign = 'right';
      ctx.fillText('★ ★ ★', w - 44, 48);
      ctx.restore();
    },
  },
  {
    id: 'retro-pixel',
    name: '레트로 픽셀',
    category: 'retro',
    previewCss: 'linear-gradient(180deg, #1e1b4b 0%, #312e81 100%)',
    textColor: '#4ade80',
    subTextColor: '#facc15',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    slotStrokeColor: '#4ade80',
    slotStrokeWidth: 6,
    drawFrameBackground: (ctx, w, h) => {
      ctx.fillStyle = '#181430';
      ctx.fillRect(0, 0, w, h);

      // CRT 스캔라인 효과
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      for (let y = 0; y < h; y += 8) {
        ctx.fillRect(0, y, w, 3);
      }
    },
    drawFrameOverlay: (ctx, w, h) => {
      ctx.save();
      // 픽셀 계단식 코너 프레임
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 6;
      ctx.strokeRect(24, 24, w - 48, h - 48);

      ctx.fillStyle = '#4ade80';
      ctx.font = '700 22px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('1UP  SCORE 9999', 50, 52);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f43f5e';
      ctx.fillText('♥ ♥ ♥', w - 50, 52);
      ctx.restore();
    },
  },
  {
    id: 'magazine-cover',
    name: '매거진 표지',
    category: 'retro',
    previewCss: 'linear-gradient(180deg, #f5f0e6 0%, #ede4d3 100%)',
    textColor: '#18181b',
    subTextColor: '#52525b',
    fontFamily: 'Georgia, "Times New Roman", "Pretendard Variable", serif',
    slotStrokeColor: '#18181b',
    slotStrokeWidth: 3,
    drawFrameBackground: (ctx, w, h) => {
      ctx.fillStyle = '#f5f0e6';
      ctx.fillRect(0, 0, w, h);
    },
    drawFrameOverlay: (ctx, w, h, layout) => {
      ctx.save();
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(layout.paddingX, 54);
      ctx.lineTo(w - layout.paddingX, 54);
      ctx.stroke();

      ctx.fillStyle = '#18181b';
      ctx.font = '900 26px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText('NUKKI MAGAZINE', layout.paddingX, 42);
      ctx.font = '600 18px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText('SPECIAL EDITION', w - layout.paddingX, 42);

      // 하단 우측 미니 바코드 장식
      const barBaseX = w - layout.paddingX - 110;
      const barY = h - 78;
      const widths = [3, 2, 5, 2, 4, 2, 3, 5, 2, 3, 2, 4, 3, 2, 5];
      let curX = barBaseX;
      ctx.fillStyle = '#18181b';
      for (const bw of widths) {
        ctx.fillRect(curX, barY, bw, 42);
        curX += bw + 4;
      }
      ctx.restore();
    },
  },
];

export function getFramePreset(id: string): FramePreset {
  return FRAME_PRESETS.find((frame) => frame.id === id) ?? FRAME_PRESETS[0];
}
