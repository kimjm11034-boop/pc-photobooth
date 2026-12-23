import { useRef, useState } from 'react';
import {
  ClipboardPaste,
  ImagePlus,
  MousePointerClick,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Type,
} from 'lucide-react';
import { getPresetZoneValue } from '../../presets/backgrounds';
import type {
  BackgroundPreset,
  CustomMemeTemplate,
  MemeOverlayLayer,
  MemeTextStyle,
  PasteTargetMode,
} from '../../types/photobooth';

interface MemeTemplateEditorProps {
  backgroundPreset: BackgroundPreset;
  memeFields: Record<string, string>;
  onChangeMemeField: (fullKey: string, value: string) => void;
  onResetMemeField: (fullKey: string) => void;
  selectedZoneKey: string | null;
  onSelectZoneKey: (key: string | null) => void;
  selectedLayerId: string | null;
  onSelectLayerId: (id: string | null) => void;
  layers: MemeOverlayLayer[];
  onAddTextLayer: () => void;
  onUpdateLayer: (id: string, patch: Partial<MemeOverlayLayer>) => void;
  onDeleteLayer: (id: string) => void;
  onClearLayers: () => void;
  onUploadStickerFile: (file: File) => void;
  onPasteStickerClipboard: () => void;
  pasteTargetMode: PasteTargetMode;
  onChangePasteTargetMode: (mode: PasteTargetMode) => void;
  savedTemplates: CustomMemeTemplate[];
  activeSavedTemplateId: string | null;
  onSaveTemplate: (name: string, overwriteId?: string | null) => void;
  onLoadTemplate: (templateId: string) => void;
  onDeleteTemplate: (templateId: string) => void;
}

const TEXT_STYLES: Array<{ id: MemeTextStyle; label: string }> = [
  { id: 'outline', label: '밈 외곽선' },
  { id: 'subtitle', label: '예능 자막' },
  { id: 'badge', label: '속보 배지' },
  { id: 'bubble', label: '말풍선' },
];

const COLOR_SWATCHES = ['#ffffff', '#fef08a', '#f87171', '#38bdf8', '#4ade80', '#18181b'];

export function MemeTemplateEditor({
  backgroundPreset,
  memeFields,
  onChangeMemeField,
  onResetMemeField,
  selectedZoneKey,
  onSelectZoneKey,
  selectedLayerId,
  onSelectLayerId,
  layers,
  onAddTextLayer,
  onUpdateLayer,
  onDeleteLayer,
  onClearLayers,
  onUploadStickerFile,
  onPasteStickerClipboard,
  pasteTargetMode,
  onChangePasteTargetMode,
  savedTemplates,
  activeSavedTemplateId,
  onSaveTemplate,
  onLoadTemplate,
  onDeleteTemplate,
}: MemeTemplateEditorProps) {
  const stickerInputRef = useRef<HTMLInputElement | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [isDraggingSticker, setIsDraggingSticker] = useState(false);

  const zones = backgroundPreset.editableZones ?? [];
  const selectedLayer =
    layers.find((l) => l.id === selectedLayerId) ?? layers[layers.length - 1] ?? null;

  const handleStickerFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onUploadStickerFile(file);
    e.target.value = '';
  };

  const handleStickerDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingSticker(false);
    const file = Array.from(e.dataTransfer.files).find((f) => f.type.startsWith('image/'));
    if (file) {
      onUploadStickerFile(file);
    }
  };

  const handleSaveNew = () => {
    const label = templateName.trim() || `나만의 짤 #${savedTemplates.length + 1}`;
    onSaveTemplate(label, null);
    setTemplateName('');
  };

  return (
    <div className="space-y-4">
      {/* 1) 현재 짤 템플릿 기본 문구·칸 영역 수정 섹션 */}
      {zones.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-sky-200 bg-sky-50/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-sky-900">
              <MousePointerClick className="h-3.5 w-3.5 text-sky-600" />
              ‘{backgroundPreset.name}’ 기본 문구·칸 ({zones.length})
            </p>
          </div>
          <p className="text-[11px] font-medium text-sky-700/85">
            왼쪽 화면의 점선 칸을 마우스로 클릭하거나 아래 칸에서 바로 고칠 수 있어요.
          </p>

          <div className="space-y-2 pt-0.5">
            {zones.map((zone) => {
              const fullKey = `${backgroundPreset.id}.${zone.key}`;
              const isSelected = selectedZoneKey === fullKey;
              const value = getPresetZoneValue(backgroundPreset, zone, memeFields);
              const isModified = memeFields[fullKey] !== undefined && memeFields[fullKey] !== zone.defaultValue;

              return (
                <div
                  key={fullKey}
                  className={`rounded-xl border p-2 transition ${
                    isSelected
                      ? 'border-violet-500 bg-white ring-2 ring-violet-500/20'
                      : 'border-sky-200/80 bg-white/90 hover:border-sky-300'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor={`zone-${fullKey}`}
                      className={`text-[11px] font-extrabold ${isSelected ? 'text-violet-700' : 'text-slate-600'}`}
                    >
                      {zone.label}
                    </label>
                    {isModified && (
                      <button
                        type="button"
                        onClick={() => onResetMemeField(fullKey)}
                        className="inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-400 hover:text-slate-700"
                        title="기본 문구로 되돌리기"
                      >
                        <RotateCcw className="h-2.5 w-2.5" />
                        초기화
                      </button>
                    )}
                  </div>
                  <input
                    id={`zone-${fullKey}`}
                    type="text"
                    maxLength={zone.maxLength ?? 36}
                    value={value}
                    onFocus={() => {
                      onSelectLayerId(null);
                      onSelectZoneKey(fullKey);
                    }}
                    onChange={(e) => onChangeMemeField(fullKey, e.target.value)}
                    placeholder={zone.placeholder ?? zone.defaultValue}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:bg-white focus:outline-none"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2) Ctrl+V 붙여넣기 대상 전환 */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px]">
        <span className="font-semibold text-slate-600">
          <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-800">
            Ctrl+V
          </kbd>{' '}
          대상
        </span>
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-0.5">
          <button
            type="button"
            onClick={() => onChangePasteTargetMode('background')}
            className={`rounded-md px-2 py-0.5 font-bold transition ${
              pasteTargetMode === 'background'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            배경 이미지
          </button>
          <button
            type="button"
            onClick={() => onChangePasteTargetMode('sticker')}
            className={`rounded-md px-2 py-0.5 font-bold transition ${
              pasteTargetMode === 'sticker'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            짤 스티커
          </button>
        </div>
      </div>

      {/* 3) 자유 문구 / 이미지 파일 / 복붙 스티커 추가 */}
      <input
        ref={stickerInputRef}
        type="file"
        accept="image/*"
        onChange={handleStickerFileChange}
        className="hidden"
      />
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingSticker(true);
        }}
        onDragLeave={() => setIsDraggingSticker(false)}
        onDrop={handleStickerDrop}
        className={`grid grid-cols-3 gap-2 rounded-2xl border-2 border-dashed p-2 transition ${
          isDraggingSticker ? 'border-violet-500 bg-violet-50' : 'border-slate-200 bg-slate-50/70'
        }`}
      >
        <button
          type="button"
          onClick={onAddTextLayer}
          className="flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-2.5 text-[11px] font-extrabold text-slate-800 shadow-xs transition hover:border-violet-400 hover:text-violet-700"
        >
          <Type className="h-4 w-4 text-violet-600" />
          <span>문구 추가</span>
        </button>
        <button
          type="button"
          onClick={() => stickerInputRef.current?.click()}
          className="flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-2.5 text-[11px] font-extrabold text-slate-800 shadow-xs transition hover:border-violet-400 hover:text-violet-700"
        >
          <ImagePlus className="h-4 w-4 text-sky-600" />
          <span>이미지 파일</span>
        </button>
        <button
          type="button"
          onClick={onPasteStickerClipboard}
          className="flex flex-col items-center justify-center gap-1 rounded-xl bg-violet-600 px-2 py-2.5 text-[11px] font-extrabold text-white shadow-xs transition hover:bg-violet-500"
        >
          <ClipboardPaste className="h-4 w-4" />
          <span>이미지 복붙</span>
        </button>
      </div>

      {/* 4) 추가된 자유 문구/스티커 목록 & 편집 */}
      {layers.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-slate-500">
              추가한 문구 · 스티커 ({layers.length}) · 화면에서 드래그 이동 가능
            </span>
            <button
              type="button"
              onClick={onClearLayers}
              className="text-[11px] font-bold text-slate-400 transition hover:text-rose-600"
            >
              전체 비우기
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {layers.map((layer, idx) => {
              const active = selectedLayer?.id === layer.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => {
                    onSelectZoneKey(null);
                    onSelectLayerId(layer.id);
                  }}
                  className={`inline-flex max-w-[140px] items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                    active
                      ? 'border-fuchsia-500 bg-fuchsia-50 text-fuchsia-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {layer.kind === 'text' ? <Type className="h-3 w-3 shrink-0" /> : <ImagePlus className="h-3 w-3 shrink-0" />}
                  <span className="truncate">
                    {layer.kind === 'text' ? layer.text || `문구 ${idx + 1}` : layer.name}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedLayer && (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-0.5">
                  <button
                    type="button"
                    onClick={() => onUpdateLayer(selectedLayer.id, { placement: 'front' })}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                      selectedLayer.placement === 'front'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    인물 앞
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateLayer(selectedLayer.id, { placement: 'behind' })}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                      selectedLayer.placement === 'behind'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    인물 뒤
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteLayer(selectedLayer.id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-rose-600 transition hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  삭제
                </button>
              </div>

              {selectedLayer.kind === 'text' ? (
                <>
                  <input
                    type="text"
                    maxLength={32}
                    value={selectedLayer.text}
                    onChange={(e) => onUpdateLayer(selectedLayer.id, { text: e.target.value })}
                    placeholder="짤에 넣을 문구 입력..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-violet-500 focus:outline-none"
                  />

                  <div className="grid grid-cols-4 gap-1">
                    {TEXT_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onUpdateLayer(selectedLayer.id, { style: st.id })}
                        className={`rounded-lg py-1.5 text-[10.5px] font-bold transition ${
                          selectedLayer.style === st.id
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-500">글자색</span>
                    <div className="flex items-center gap-1.5">
                      {COLOR_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => onUpdateLayer(selectedLayer.id, { color: hex })}
                          className={`h-5 w-5 rounded-full border-2 transition ${
                            selectedLayer.color === hex
                              ? 'scale-110 border-violet-600 ring-2 ring-violet-300'
                              : 'border-slate-300'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-label={`색상 ${hex}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11px] font-semibold text-slate-500">
                    <label className="space-y-1">
                      <span>가로 {Math.round(selectedLayer.x * 100)}%</span>
                      <input
                        type="range"
                        min={10}
                        max={90}
                        value={Math.round(selectedLayer.x * 100)}
                        onChange={(e) => onUpdateLayer(selectedLayer.id, { x: Number(e.target.value) / 100 })}
                        className="h-1.5 w-full accent-violet-600"
                      />
                    </label>
                    <label className="space-y-1">
                      <span>세로 {Math.round(selectedLayer.y * 100)}%</span>
                      <input
                        type="range"
                        min={10}
                        max={92}
                        value={Math.round(selectedLayer.y * 100)}
                        onChange={(e) => onUpdateLayer(selectedLayer.id, { y: Number(e.target.value) / 100 })}
                        className="h-1.5 w-full accent-violet-600"
                      />
                    </label>
                    <label className="space-y-1">
                      <span>크기 {selectedLayer.fontSize}</span>
                      <input
                        type="range"
                        min={4}
                        max={16}
                        value={selectedLayer.fontSize}
                        onChange={(e) => onUpdateLayer(selectedLayer.id, { fontSize: Number(e.target.value) })}
                        className="h-1.5 w-full accent-violet-600"
                      />
                    </label>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold text-slate-500">
                  <label className="space-y-1">
                    <span>가로 {Math.round(selectedLayer.x * 100)}%</span>
                    <input
                      type="range"
                      min={5}
                      max={95}
                      value={Math.round(selectedLayer.x * 100)}
                      onChange={(e) => onUpdateLayer(selectedLayer.id, { x: Number(e.target.value) / 100 })}
                      className="h-1.5 w-full accent-violet-600"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>세로 {Math.round(selectedLayer.y * 100)}%</span>
                    <input
                      type="range"
                      min={5}
                      max={95}
                      value={Math.round(selectedLayer.y * 100)}
                      onChange={(e) => onUpdateLayer(selectedLayer.id, { y: Number(e.target.value) / 100 })}
                      className="h-1.5 w-full accent-violet-600"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>크기 {Math.round(selectedLayer.scale * 100)}%</span>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      value={Math.round(selectedLayer.scale * 100)}
                      onChange={(e) => onUpdateLayer(selectedLayer.id, { scale: Number(e.target.value) / 100 })}
                      className="h-1.5 w-full accent-violet-600"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>회전 {selectedLayer.rotation}°</span>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={selectedLayer.rotation}
                      onChange={(e) => onUpdateLayer(selectedLayer.id, { rotation: Number(e.target.value) })}
                      className="h-1.5 w-full accent-violet-600"
                    />
                  </label>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-3 text-center text-xs font-medium text-slate-400">
          문구나 이미지 스티커를 추가하면 화면에서 마우스로 끌어 위치도 바꿀 수 있어요!
        </div>
      )}

      {/* 5) 나만의 짤 템플릿 저장 / 수정 / 불러오기 */}
      <div className="space-y-2 border-t border-slate-100 pt-3">
        <p className="text-[11px] font-extrabold text-slate-500">나만의 짤 템플릿 저장 · 재사용</p>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            maxLength={16}
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            placeholder="템플릿 이름 (예: 퇴근짤)"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleSaveNew}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            저장
          </button>
          {activeSavedTemplateId && (
            <button
              type="button"
              onClick={() => onSaveTemplate(templateName.trim(), activeSavedTemplateId)}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
              title="현재 템플릿 덮어쓰기"
            >
              <Save className="h-3.5 w-3.5" />
              수정
            </button>
          )}
        </div>

        {savedTemplates.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <p className="flex items-center gap-1 text-[11px] font-bold text-slate-500">
              <Sparkles className="h-3 w-3 text-amber-500" />
              저장된 내 짤 ({savedTemplates.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {savedTemplates.map((tpl) => {
                const active = activeSavedTemplateId === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${
                      active
                        ? 'border-amber-400 bg-amber-50 text-amber-800'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onLoadTemplate(tpl.id)}
                      className="max-w-[110px] truncate hover:underline"
                    >
                      {tpl.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTemplate(tpl.id)}
                      className="text-slate-400 hover:text-rose-600"
                      aria-label={`${tpl.name} 삭제`}
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
