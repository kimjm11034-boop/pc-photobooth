import { useEffect, useRef, useState } from 'react';
import { Check, Move, RotateCcw, Trash2, Type } from 'lucide-react';
import { getPresetZoneValue } from '../../presets/backgrounds';
import type { BackgroundPreset, MemeOverlayLayer } from '../../types/photobooth';

interface MemeCanvasOverlayProps {
  backgroundPreset: BackgroundPreset;
  isSegmentationEnabled: boolean;
  memeFields: Record<string, string>;
  onChangeMemeField: (fullKey: string, value: string) => void;
  onResetMemeField: (fullKey: string) => void;
  memeLayers: MemeOverlayLayer[];
  selectedZoneKey: string | null;
  onSelectZoneKey: (key: string | null) => void;
  selectedLayerId: string | null;
  onSelectLayerId: (id: string | null) => void;
  onUpdateLayer: (id: string, patch: Partial<MemeOverlayLayer>) => void;
  onDeleteLayer: (id: string) => void;
}

/**
 * 웹캠 프리뷰 캔버스 위에 겹쳐지는 마우스 클릭·드래그 직접 편집 오버레이
 * - 짤 템플릿의 각 문구/칸 영역을 점선 박스로 시각화해 클릭 즉시 인라인 수정
 * - 사용자가 추가한 문구·이미지 스티커를 마우스로 클릭 선택 및 드래그 이동
 */
export function MemeCanvasOverlay({
  backgroundPreset,
  isSegmentationEnabled,
  memeFields,
  onChangeMemeField,
  onResetMemeField,
  memeLayers,
  selectedZoneKey,
  onSelectZoneKey,
  selectedLayerId,
  onSelectLayerId,
  onUpdateLayer,
  onDeleteLayer,
}: MemeCanvasOverlayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inlineInputRef = useRef<HTMLInputElement | null>(null);

  const [dragState, setDragState] = useState<{
    layerId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const zones = isSegmentationEnabled ? (backgroundPreset.editableZones ?? []) : [];

  const activeZone = selectedZoneKey
    ? zones.find((z) => `${backgroundPreset.id}.${z.key}` === selectedZoneKey) ?? null
    : null;

  const activeLayer = selectedLayerId
    ? memeLayers.find((l) => l.id === selectedLayerId) ?? null
    : null;

  // 영역 선택 시 인라인 입력창 자동 포커스
  useEffect(() => {
    if (activeZone || activeLayer?.kind === 'text') {
      requestAnimationFrame(() => inlineInputRef.current?.focus());
    }
  }, [activeZone, activeLayer?.id, activeLayer?.kind]);

  // 스티커/문구 레이어 마우스 드래그 이동 처리
  useEffect(() => {
    if (!dragState) return;

    const handlePointerMove = (e: PointerEvent) => {
      const box = containerRef.current?.getBoundingClientRect();
      if (!box || box.width === 0 || box.height === 0) return;

      const dx = (e.clientX - dragState.startClientX) / box.width;
      const dy = (e.clientY - dragState.startClientY) / box.height;

      const nextX = Math.min(0.95, Math.max(0.05, dragState.origX + dx));
      const nextY = Math.min(0.94, Math.max(0.06, dragState.origY + dy));

      onUpdateLayer(dragState.layerId, {
        x: Math.round(nextX * 100) / 100,
        y: Math.round(nextY * 100) / 100,
      });
    };

    const handlePointerUp = () => {
      setDragState(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragState, onUpdateLayer]);

  const clearSelection = () => {
    onSelectZoneKey(null);
    onSelectLayerId(null);
  };

  return (
    <div
      ref={containerRef}
      onClick={clearSelection}
      className="absolute inset-0 z-10 select-none"
    >
      {/* 1) 짤 템플릿 기본 문구·칸 영역 (점선 클릭 박스) */}
      {zones.map((zone) => {
        const fullKey = `${backgroundPreset.id}.${zone.key}`;
        const isSelected = selectedZoneKey === fullKey;
        return (
          <button
            key={fullKey}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectLayerId(null);
              onSelectZoneKey(fullKey);
            }}
            style={{
              left: `${zone.x * 100}%`,
              top: `${zone.y * 100}%`,
              width: `${zone.w * 100}%`,
              height: `${zone.h * 100}%`,
            }}
            className={`group absolute rounded-lg transition ${
              isSelected
                ? 'border-2 border-violet-400 bg-violet-500/20 shadow-[0_0_0_2px_rgba(139,92,246,0.45)]'
                : 'border-2 border-dashed border-sky-300/80 bg-sky-400/5 hover:border-violet-400 hover:bg-violet-500/15'
            }`}
            title={`클릭해서 '${zone.label}' 수정`}
          >
            <span
              className={`pointer-events-none absolute -top-5 left-0 inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-extrabold shadow-sm transition ${
                isSelected
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-900/85 text-sky-200 opacity-90 group-hover:bg-violet-600 group-hover:text-white'
              }`}
            >
              <Type className="h-2.5 w-2.5" />
              {zone.label}
            </span>
          </button>
        );
      })}

      {/* 2) 사용자 추가 문구·이미지 스티커 레이어 (클릭 + 마우스 드래그 이동) */}
      {memeLayers.map((layer) => {
        const isSelected = selectedLayerId === layer.id;
        const boxW =
          layer.kind === 'image'
            ? Math.max(12, layer.scale * 100)
            : Math.min(82, Math.max(22, (layer.text.length || 6) * layer.fontSize * 0.42));
        const boxH =
          layer.kind === 'image'
            ? Math.max(
                12,
                layer.scale *
                  100 *
                  (layer.image.naturalWidth > 0
                    ? layer.image.naturalHeight / layer.image.naturalWidth
                    : 1) *
                  (16 / 9)
              )
            : Math.max(11, layer.fontSize * 1.65);

        return (
          <div
            key={layer.id}
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              onSelectZoneKey(null);
              onSelectLayerId(layer.id);
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              onSelectZoneKey(null);
              onSelectLayerId(layer.id);
              setDragState({
                layerId: layer.id,
                startClientX: e.clientX,
                startClientY: e.clientY,
                origX: layer.x,
                origY: layer.y,
              });
            }}
            style={{
              left: `${layer.x * 100}%`,
              top: `${layer.y * 100}%`,
              width: `${boxW}%`,
              height: `${boxH}%`,
              transform: `translate(-50%, -50%)${layer.kind === 'image' && layer.rotation ? ` rotate(${layer.rotation}deg)` : ''}`,
            }}
            className={`group absolute cursor-grab rounded-lg transition active:cursor-grabbing ${
              isSelected
                ? 'border-2 border-fuchsia-400 bg-fuchsia-500/15 shadow-[0_0_0_2px_rgba(217,70,239,0.4)]'
                : 'border-2 border-dashed border-amber-300/85 bg-amber-400/5 hover:border-fuchsia-400'
            }`}
            title="클릭하여 편집 · 마우스로 드래그해 위치 이동"
          >
            <span
              className={`pointer-events-none absolute -top-5 left-0 inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-extrabold shadow-sm ${
                isSelected ? 'bg-fuchsia-600 text-white' : 'bg-slate-900/85 text-amber-200'
              }`}
            >
              <Move className="h-2.5 w-2.5" />
              {layer.kind === 'text' ? '추가 문구 (드래그)' : `${layer.name} (드래그)`}
            </span>
          </div>
        );
      })}

      {/* 3) 클릭한 문구/칸을 그 자리에서 바로 고치는 인라인 팝업 입력 바 */}
      {activeZone && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-3 left-1/2 z-20 flex w-[min(92%,520px)] -translate-x-1/2 items-center gap-2 rounded-2xl border border-violet-300 bg-white/95 p-2 shadow-[0_14px_36px_rgba(15,23,42,0.28)] backdrop-blur-md"
        >
          <span className="shrink-0 rounded-xl bg-violet-100 px-2.5 py-1.5 text-[11px] font-extrabold text-violet-800">
            {activeZone.label}
          </span>
          <input
            ref={inlineInputRef}
            type="text"
            maxLength={activeZone.maxLength ?? 36}
            value={getPresetZoneValue(backgroundPreset, activeZone, memeFields)}
            onChange={(e) =>
              onChangeMemeField(`${backgroundPreset.id}.${activeZone.key}`, e.target.value)
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') {
                onSelectZoneKey(null);
              }
            }}
            placeholder={activeZone.placeholder ?? activeZone.defaultValue}
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={() => onResetMemeField(`${backgroundPreset.id}.${activeZone.key}`)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            title="기본 문구로 복원"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectZoneKey(null)}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-violet-500"
          >
            <Check className="h-3.5 w-3.5" />
            완료
          </button>
        </div>
      )}

      {!activeZone && activeLayer?.kind === 'text' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-3 left-1/2 z-20 flex w-[min(92%,520px)] -translate-x-1/2 items-center gap-2 rounded-2xl border border-fuchsia-300 bg-white/95 p-2 shadow-[0_14px_36px_rgba(15,23,42,0.28)] backdrop-blur-md"
        >
          <span className="shrink-0 rounded-xl bg-fuchsia-100 px-2.5 py-1.5 text-[11px] font-extrabold text-fuchsia-800">
            추가 문구
          </span>
          <input
            ref={inlineInputRef}
            type="text"
            maxLength={36}
            value={activeLayer.text}
            onChange={(e) => onUpdateLayer(activeLayer.id, { text: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') {
                onSelectLayerId(null);
              }
            }}
            placeholder="짤 문구 입력..."
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-fuchsia-500 focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              onDeleteLayer(activeLayer.id);
              onSelectLayerId(null);
            }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-rose-200 text-rose-500 transition hover:bg-rose-50"
            title="문구 삭제"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectLayerId(null)}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-fuchsia-600 px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-fuchsia-500"
          >
            <Check className="h-3.5 w-3.5" />
            완료
          </button>
        </div>
      )}
    </div>
  );
}
