import type { FramePreset } from '../types/photobooth';

export const FRAME_PRESETS: FramePreset[] = [
  // ── 클래식 & 미니멀 (6종) ──────────────────────────────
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
    id: 'cream-ivory',
    name: '크림 아이보리',
    category: 'classic',
    previewCss: '#f6f1e7',
    textColor: '#3f3428',
    subTextColor: '#8c7a65',
    fontFamily: 'Georgia, "Pretendard Variable", serif',
    slotStrokeColor: 'rgba(63,52,40,0.16)',
    slotStrokeWidth: 2,
    drawFrameBackground: (ctx, w, h) => {
      ctx.fillStyle = '#f6f1e7';
      ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'deep-navy',
    name: '딥 네이비',
    category: 'classic',
    previewCss: '#0f172a',
    textColor: '#f8fafc',
    subTextColor: '#94a3b8',
    fontFamily: '"Pretendard Variable", Pretendard, sans-serif',
    slotStrokeColor: 'rgba(148, 163, 184, 0.25)',
    slotStrokeWidth: 2,
    drawFrameBackground: (ctx, w, h) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'film-roll',
    name: '35mm 필름 롤',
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

      ctx.fillStyle = '#1f1d1b';
      ctx.fillRect(48, 0, w - 96, h);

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
    drawFrameOverlay: (ctx, w) => {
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
  {
    id: 'polaroid-classic',
    name: '폴라로이드 감성',
    category: 'classic',
    previewCss: 'linear-gradient(180deg, #ffffff 0%, #f4f4f0 100%)',
    textColor: '#27272a',
    subTextColor: '#71717a',
    fontFamily: '"Pretendard Variable", sans-serif',
    slotStrokeColor: 'rgba(0,0,0,0.12)',
    slotStrokeWidth: 3,
    drawFrameBackground: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(1, '#f3f1eb');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
    drawFrameOverlay: (ctx, w, h) => {
      ctx.save();
      ctx.strokeStyle = 'rgba(24,24,27,0.08)';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, w - 14, h - 14);
      ctx.restore();
    },
  },

  // ── 파스텔 & 패턴 (5종) ──────────────────────────────
  {
    id: 'pastel-gradient',
    name: '파스텔 블러쉬',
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
    name: '체리 깅엄 체크',
    category: 'pattern',
    previewCss:
      'repeating-linear-gradient(90deg, rgba(244,114,182,0.25) 0 12px, transparent 12px 24px), repeating-linear-gradient(0deg, rgba(244,114,182,0.25) 0 12px, #fff1f2 12px 24px)',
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
    name: '스카이 도트',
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
  {
    id: 'pink-stripe',
    name: '스트로베리 스트라이프',
    category: 'pattern',
    previewCss:
      'repeating-linear-gradient(90deg, #ffe4e6 0 12px, #fda4af 12px 24px)',
    textColor: '#881337',
    subTextColor: '#9f1239',
    fontFamily: '"Pretendard Variable", Pretendard, sans-serif',
    slotStrokeColor: '#ffffff',
    slotStrokeWidth: 8,
    drawFrameBackground: (ctx, w, h) => {
      const stripeW = 42;
      for (let x = 0; x < w; x += stripeW * 2) {
        ctx.fillStyle = '#fff1f2';
        ctx.fillRect(x, 0, stripeW, h);
        ctx.fillStyle = '#fecdd3';
        ctx.fillRect(x + stripeW, 0, stripeW, h);
      }
    },
  },
  {
    id: 'lemon-checker',
    name: '레몬 체커보드',
    category: 'pattern',
    previewCss:
      'repeating-conic-gradient(#fef08a 0% 25%, #fffbeb 0% 50%) 0 0 / 20px 20px',
    textColor: '#713f12',
    subTextColor: '#a16207',
    fontFamily: '"Pretendard Variable", Pretendard, sans-serif',
    slotStrokeColor: '#713f12',
    slotStrokeWidth: 4,
    drawFrameBackground: (ctx, w, h) => {
      const size = 48;
      for (let y = 0; y < h; y += size) {
        for (let x = 0; x < w; x += size) {
          const isEven = (Math.floor(x / size) + Math.floor(y / size)) % 2 === 0;
          ctx.fillStyle = isEven ? '#fef08a' : '#fffbeb';
          ctx.fillRect(x, y, size, size);
        }
      }
    },
  },

  // ── 레트로 & 컨셉 (5종) ──────────────────────────────
  {
    id: 'photo-receipt',
    name: '감성 포토 영수증',
    category: 'retro',
    previewCss: 'repeating-linear-gradient(180deg, #fafaf9 0 10px, #f4f4f5 10px 11px)',
    textColor: '#18181b',
    subTextColor: '#52525b',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    slotStrokeColor: '#18181b',
    slotStrokeWidth: 2,
    drawFrameBackground: (ctx, w, h) => {
      ctx.fillStyle = '#f8f8f6';
      ctx.fillRect(0, 0, w, h);

      // 상단·하단 영수증 톱니 절취선
      ctx.fillStyle = '#e4e4e7';
      const tooth = 24;
      for (let x = 0; x < w; x += tooth) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + tooth / 2, 12);
        ctx.lineTo(x + tooth, 0);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.lineTo(x + tooth / 2, h - 12);
        ctx.lineTo(x + tooth, h);
        ctx.fill();
      }
    },
    drawFrameOverlay: (ctx, w, h, layout) => {
      ctx.save();
      ctx.fillStyle = '#18181b';
      ctx.font = '700 20px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('*** NUKKI PHOTO RECEIPT ***', w / 2, 42);

      // 점선 구분선
      ctx.strokeStyle = '#71717a';
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(layout.paddingX, h - layout.footerHeight + 12);
      ctx.lineTo(w - layout.paddingX, h - layout.footerHeight + 12);
      ctx.stroke();
      ctx.setLineDash([]);

      // 하단 미니 바코드
      const widths = [3, 2, 5, 2, 3, 2, 4, 2, 5, 3, 2, 4, 2, 3, 5, 2, 3];
      let cx = w - layout.paddingX - 135;
      for (const bw of widths) {
        ctx.fillRect(cx, h - 68, bw, 34);
        cx += bw + 4;
      }
      ctx.restore();
    },
  },
  {
    id: 'breaking-newspaper',
    name: '호외 신문 1면',
    category: 'retro',
    previewCss: 'linear-gradient(180deg, #e7e2d3 0%, #dcd5c2 100%)',
    textColor: '#1c1917',
    subTextColor: '#44403c',
    fontFamily: 'Georgia, "Times New Roman", "Pretendard Variable", serif',
    slotStrokeColor: '#1c1917',
    slotStrokeWidth: 3,
    drawFrameBackground: (ctx, w, h) => {
      ctx.fillStyle = '#e8e2d2';
      ctx.fillRect(0, 0, w, h);
    },
    drawFrameOverlay: (ctx, w, _h, layout) => {
      ctx.save();
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(layout.paddingX, 52, w - layout.paddingX * 2, 4);
      ctx.fillRect(layout.paddingX, 60, w - layout.paddingX * 2, 1.5);

      ctx.font = '900 28px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('THE DAILY NUKKI · 호외 특보', w / 2, 40);
      ctx.restore();
    },
  },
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
    name: '레트로 픽셀 아케이드',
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

      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      for (let y = 0; y < h; y += 8) {
        ctx.fillRect(0, y, w, 3);
      }
    },
    drawFrameOverlay: (ctx, w, h) => {
      ctx.save();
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
