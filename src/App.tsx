import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import { CameraStage } from './components/camera/CameraStage';
import { FilmStripBar } from './components/camera/FilmStripBar';
import { FloatingToolDock, type InspectorTool } from './components/camera/FloatingToolDock';
import { ToastContainer } from './components/common/ToastContainer';
import { EditorView, type EditCutTarget } from './components/editor/EditorView';
import { ControlPanel } from './components/selector/ControlPanel';
import { useSegmentation } from './hooks/useSegmentation';
import { useSpacebar } from './hooks/useSpacebar';
import { useWebcam } from './hooks/useWebcam';
import { getBackgroundPreset } from './presets/backgrounds';
import { getFramePreset } from './presets/frames';
import { getLayoutPreset, getLayoutsByCutCount } from './presets/layouts';
import type {
  AppMode,
  CapturedCut,
  CountdownSeconds,
  CustomBackgroundItem,
  CustomMemeTemplate,
  CutCount,
  CutStyleConfig,
  MemeImageLayer,
  MemeOverlayLayer,
  MemeTextLayer,
  PasteTargetMode,
  ToastMessage,
} from './types/photobooth';
import { playCountdownBeep, playShutterSound } from './utils/sound';

const INITIAL_CUT_COUNT: CutCount = 4;

function cloneStyle(style: CutStyleConfig): CutStyleConfig {
  return {
    backgroundId: style.backgroundId,
    customBgId: style.customBgId,
    isSegmentationEnabled: style.isSegmentationEnabled,
    memeFields: { ...style.memeFields },
    memeLayers: style.memeLayers.map((l) => ({ ...l })),
  };
}

export function App() {
  const [appMode, setAppMode] = useState<AppMode>('capture');
  const [activeTool, setActiveTool] = useState<InspectorTool>('background');

  // 카메라 & 자동 정밀 누끼 설정 (현재 촬영 중인 라이브 스타일)
  const [isMirrored, setIsMirrored] = useState(true);
  const [isSegmentationEnabled, setIsSegmentationEnabled] = useState(true);
  const [countdownSetting, setCountdownSetting] = useState<CountdownSeconds>(3);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // 배경 · 짤 템플릿 편집 상태 (촬영 모드 라이브 기준)
  const [selectedBackgroundId, setSelectedBackgroundId] = useState('solid-white');
  const [customBgItems, setCustomBgItems] = useState<CustomBackgroundItem[]>([]);
  const [activeCustomBgId, setActiveCustomBgId] = useState<string | null>(null);
  const [memeFields, setMemeFields] = useState<Record<string, string>>({});
  const [memeLayers, setMemeLayers] = useState<MemeOverlayLayer[]>([]);
  const [pasteTargetMode, setPasteTargetMode] = useState<PasteTargetMode>('background');
  const [savedTemplates, setSavedTemplates] = useState<CustomMemeTemplate[]>([]);
  const [activeSavedTemplateId, setActiveSavedTemplateId] = useState<string | null>(null);
  const [isZoneEditVisible, setIsZoneEditVisible] = useState(true);
  const [selectedZoneKey, setSelectedZoneKey] = useState<string | null>(null);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);

  // 컷 수 · 레이아웃 · 프레임
  const [cutCount, setCutCount] = useState<CutCount>(INITIAL_CUT_COUNT);
  const [selectedLayoutId, setSelectedLayoutId] = useState('4-strip');
  const [selectedFrameId, setSelectedFrameId] = useState('classic-black');

  // 편집기 텍스트 · 날짜 · 컷별 수정 대상 ('all' 또는 특정 컷 인덱스)
  const [footerText, setFooterText] = useState('');
  const [showDate, setShowDate] = useState(true);
  const [editTarget, setEditTarget] = useState<EditCutTarget>(0);

  // 촬영된 컷 배열 & 재촬영 상태
  const [cuts, setCuts] = useState<Array<CapturedCut | null>>(() =>
    Array.from({ length: INITIAL_CUT_COUNT }, () => null)
  );
  const [retakeIndex, setRetakeIndex] = useState<number | null>(null);
  const [returnToEditorAfterRetake, setReturnToEditorAfterRetake] = useState(false);

  // 카운트다운 & 셔터 플래시 & 토스트
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const autoAdvanceTimerRef = useRef<number | null>(null);

  const activeCustomBg = useMemo(
    () => customBgItems.find((item) => item.id === activeCustomBgId) ?? customBgItems[0] ?? null,
    [customBgItems, activeCustomBgId]
  );

  const liveStyle: CutStyleConfig = useMemo(
    () => ({
      backgroundId: selectedBackgroundId,
      customBgId: activeCustomBg?.id ?? null,
      isSegmentationEnabled,
      memeFields,
      memeLayers,
    }),
    [selectedBackgroundId, activeCustomBg?.id, isSegmentationEnabled, memeFields, memeLayers]
  );

  // 편집 화면에서 현재 선택된 컷(또는 전체 기준 첫 컷)의 스타일
  const editorActiveStyle: CutStyleConfig = useMemo(() => {
    if (typeof editTarget === 'number' && cuts[editTarget]) {
      return cuts[editTarget]!.style;
    }
    const firstCut = cuts.find(Boolean);
    return firstCut ? firstCut.style : liveStyle;
  }, [cuts, editTarget, liveStyle]);

  const backgroundPreset = useMemo(
    () => getBackgroundPreset(selectedBackgroundId),
    [selectedBackgroundId]
  );
  const layoutPreset = useMemo(() => getLayoutPreset(selectedLayoutId), [selectedLayoutId]);
  const framePreset = useMemo(() => getFramePreset(selectedFrameId), [selectedFrameId]);

  const notify = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const webcam = useWebcam(appMode === 'capture');

  const { segmentationStatus, segmentationError, captureCurrentFrame } = useSegmentation({
    videoRef: webcam.videoRef,
    canvasRef: previewCanvasRef,
    isCameraReady: webcam.status === 'ready',
    isActive: appMode === 'capture',
    isMirrored,
    isSegmentationEnabled,
    backgroundPreset,
    customBgImage: activeCustomBg?.image ?? null,
    memeFields,
    memeLayers,
  });

  const activeSlotIndex = useMemo(() => {
    if (retakeIndex !== null && retakeIndex < cutCount) {
      return retakeIndex;
    }
    const firstEmpty = cuts.findIndex((c) => c === null);
    return firstEmpty === -1 ? null : firstEmpty;
  }, [cuts, cutCount, retakeIndex]);

  const filledCount = useMemo(() => cuts.filter(Boolean).length, [cuts]);

  const clearCountdownTimer = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdownValue(null);
  }, []);

  useEffect(() => {
    return () => {
      clearCountdownTimer();
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (autoAdvanceTimerRef.current !== null) window.clearTimeout(autoAdvanceTimerRef.current);
    };
  }, [clearCountdownTimer]);

  /** 편집 모드에서 선택된 컷(또는 전체 컷)의 스타일을 안전하게 업데이트하는 헬퍼 */
  const updateEditorCutStyles = useCallback(
    (updater: (prevStyle: CutStyleConfig) => CutStyleConfig) => {
      setCuts((prev) =>
        prev.map((cut, idx) => {
          if (!cut) return null;
          if (editTarget === 'all' || editTarget === idx) {
            return { ...cut, style: updater(cut.style) };
          }
          return cut;
        })
      );
    },
    [editTarget]
  );

  /** 편집 모드로 진입할 때 유효한 첫 컷을 기본 편집 대상으로 지정 */
  const openEditorMode = useCallback(() => {
    clearCountdownTimer();
    const firstIdx = cuts.findIndex(Boolean);
    if (firstIdx !== -1 && (typeof editTarget !== 'number' || !cuts[editTarget])) {
      setEditTarget(firstIdx);
    }
    setSelectedZoneKey(null);
    setSelectedLayerId(null);
    setAppMode('editor');
  }, [clearCountdownTimer, cuts, editTarget]);

  const registerCustomBackgroundBlob = useCallback(
    (blob: Blob, label: string) => {
      if (!blob.type.startsWith('image/')) {
        notify('error', '이미지 파일(PNG, JPG, WebP 등)만 등록할 수 있습니다.');
        return;
      }

      const objectUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const newItem: CustomBackgroundItem = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: label,
          url: objectUrl,
          image: img,
        };
        setCustomBgItems((prev) => [newItem, ...prev].slice(0, 8));

        if (appMode === 'editor') {
          updateEditorCutStyles((st) => ({
            ...st,
            backgroundId: 'custom-upload',
            customBgId: newItem.id,
            isSegmentationEnabled: true,
          }));
          notify(
            'success',
            editTarget === 'all'
              ? `'${label}' 이미지를 전체 컷 배경으로 적용했습니다!`
              : `'${label}' 이미지를 ${editTarget + 1}번 컷 배경으로 적용했습니다!`
          );
        } else {
          setActiveCustomBgId(newItem.id);
          setSelectedBackgroundId('custom-upload');
          setIsSegmentationEnabled(true);
          notify('success', `'${label}' 이미지를 배경으로 적용했습니다!`);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        notify('error', '이미지를 불러올 수 없습니다.');
      };
      img.src = objectUrl;
    },
    [appMode, editTarget, notify, updateEditorCutStyles]
  );

  const addStickerImageBlob = useCallback(
    (blob: Blob, label: string) => {
      if (!blob.type.startsWith('image/')) {
        notify('error', '이미지 파일만 짤 스티커로 추가할 수 있습니다.');
        return;
      }

      const objectUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const newLayer: MemeImageLayer = {
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'image',
          name: label,
          url: objectUrl,
          image: img,
          x: 0.78,
          y: 0.28,
          scale: 0.28,
          rotation: 0,
          placement: 'front',
        };

        if (appMode === 'editor') {
          updateEditorCutStyles((st) => ({
            ...st,
            memeLayers: [...st.memeLayers, { ...newLayer }],
          }));
          setSelectedZoneKey(null);
          setSelectedLayerId(newLayer.id);
          notify(
            'success',
            editTarget === 'all'
              ? `'${label}' 스티커를 전체 컷에 추가했습니다!`
              : `'${label}' 스티커를 ${editTarget + 1}번 컷에 추가했습니다!`
          );
        } else {
          setMemeLayers((prev) => [...prev, newLayer]);
          setSelectedZoneKey(null);
          setSelectedLayerId(newLayer.id);
          setIsZoneEditVisible(true);
          notify('success', `'${label}' 스티커를 짤에 추가했습니다!`);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        notify('error', '스티커 이미지를 불러올 수 없습니다.');
      };
      img.src = objectUrl;
    },
    [appMode, editTarget, notify, updateEditorCutStyles]
  );

  const handleUploadCustomBg = useCallback(
    (file: File) => {
      registerCustomBackgroundBlob(file, file.name || '업로드 배경');
    },
    [registerCustomBackgroundBlob]
  );

  const handleUploadStickerFile = useCallback(
    (file: File) => {
      addStickerImageBlob(file, file.name || '스티커 이미지');
    },
    [addStickerImageBlob]
  );

  const readClipboardImage = useCallback(
    async (target: PasteTargetMode) => {
      if (!navigator.clipboard?.read) {
        notify('info', '이 브라우저에서는 Ctrl+V 단축키로 이미지를 바로 붙여넣어 주세요.');
        return;
      }
      try {
        const items = await navigator.clipboard.read();
        for (const clipItem of items) {
          const imageType = clipItem.types.find((t) => t.startsWith('image/'));
          if (imageType) {
            const blob = await clipItem.getType(imageType);
            if (target === 'sticker') {
              addStickerImageBlob(blob, '복붙 스티커');
            } else {
              registerCustomBackgroundBlob(blob, '클립보드 배경');
            }
            return;
          }
        }
        notify('info', '클립보드에 복사된 이미지가 없습니다. 이미지를 복사한 뒤 다시 눌러보세요.');
      } catch {
        notify('info', '클립보드 권한이 거부되었거나 지원되지 않습니다. Ctrl+V를 직접 눌러 붙여넣어 주세요.');
      }
    },
    [addStickerImageBlob, notify, registerCustomBackgroundBlob]
  );

  useEffect(() => {
    const handleGlobalPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;

      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            event.preventDefault();
            if (pasteTargetMode === 'sticker') {
              addStickerImageBlob(blob, '복붙 스티커');
            } else {
              registerCustomBackgroundBlob(blob, '붙여넣은 배경');
            }
            return;
          }
        }
      }
    };

    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, [addStickerImageBlob, pasteTargetMode, registerCustomBackgroundBlob]);

  // ── 촬영 모드 전용 핸들러 ──
  const handleSelectBackgroundLive = useCallback((id: string) => {
    setSelectedBackgroundId(id);
    setSelectedZoneKey(null);
  }, []);

  const handleSelectTool = useCallback((tool: InspectorTool) => {
    setActiveTool(tool);
    if (tool === 'meme-editor') {
      setIsZoneEditVisible(true);
    }
  }, []);

  const handleChangeMemeFieldLive = useCallback((fullKey: string, value: string) => {
    setMemeFields((prev) => ({ ...prev, [fullKey]: value }));
  }, []);

  const handleResetMemeFieldLive = useCallback((fullKey: string) => {
    setMemeFields((prev) => {
      const next = { ...prev };
      delete next[fullKey];
      return next;
    });
  }, []);

  const handleAddTextLayerLive = useCallback(() => {
    const newText: MemeTextLayer = {
      id: `txt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'text',
      text: '여기에 짤 문구 입력!',
      x: 0.5,
      y: 0.84,
      fontSize: 8,
      color: '#fef08a',
      style: 'outline',
      placement: 'front',
    };
    setMemeLayers((prev) => [...prev, newText]);
    setSelectedZoneKey(null);
    setSelectedLayerId(newText.id);
    setIsZoneEditVisible(true);
  }, []);

  const handleUpdateLayerLive = useCallback((id: string, patch: Partial<MemeOverlayLayer>) => {
    setMemeLayers((prev) =>
      prev.map((layer) => (layer.id === id ? ({ ...layer, ...patch } as MemeOverlayLayer) : layer))
    );
  }, []);

  const handleDeleteLayerLive = useCallback((id: string) => {
    setMemeLayers((prev) => prev.filter((layer) => layer.id !== id));
    setSelectedLayerId((prev) => (prev === id ? null : prev));
  }, []);

  const handleClearLayersLive = useCallback(() => {
    setMemeLayers([]);
    setSelectedLayerId(null);
    notify('info', '추가한 짤 문구·스티커를 모두 비웠습니다.');
  }, [notify]);

  // ── 편집 모드 컷별 수정 핸들러 ──
  const handleEditorSelectBackground = useCallback(
    (id: string) => {
      setSelectedZoneKey(null);
      updateEditorCutStyles((st) => ({ ...st, backgroundId: id }));
    },
    [updateEditorCutStyles]
  );

  const handleEditorSelectCustomBg = useCallback(
    (itemId: string) => {
      updateEditorCutStyles((st) => ({ ...st, customBgId: itemId, backgroundId: 'custom-upload' }));
    },
    [updateEditorCutStyles]
  );

  const handleEditorToggleSegmentation = useCallback(() => {
    const nextVal = !editorActiveStyle.isSegmentationEnabled;
    updateEditorCutStyles((st) => ({ ...st, isSegmentationEnabled: nextVal }));
  }, [editorActiveStyle.isSegmentationEnabled, updateEditorCutStyles]);

  const handleEditorEnableSegmentation = useCallback(() => {
    updateEditorCutStyles((st) => ({ ...st, isSegmentationEnabled: true }));
  }, [updateEditorCutStyles]);

  const handleEditorChangeMemeField = useCallback(
    (fullKey: string, value: string) => {
      updateEditorCutStyles((st) => ({
        ...st,
        memeFields: { ...st.memeFields, [fullKey]: value },
      }));
    },
    [updateEditorCutStyles]
  );

  const handleEditorResetMemeField = useCallback(
    (fullKey: string) => {
      updateEditorCutStyles((st) => {
        const nextFields = { ...st.memeFields };
        delete nextFields[fullKey];
        return { ...st, memeFields: nextFields };
      });
    },
    [updateEditorCutStyles]
  );

  const handleEditorAddTextLayer = useCallback(() => {
    const newText: MemeTextLayer = {
      id: `txt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'text',
      text: '여기에 짤 문구 입력!',
      x: 0.5,
      y: 0.84,
      fontSize: 8,
      color: '#fef08a',
      style: 'outline',
      placement: 'front',
    };
    updateEditorCutStyles((st) => ({
      ...st,
      memeLayers: [...st.memeLayers, { ...newText }],
    }));
    setSelectedZoneKey(null);
    setSelectedLayerId(newText.id);
  }, [updateEditorCutStyles]);

  const handleEditorUpdateLayer = useCallback(
    (id: string, patch: Partial<MemeOverlayLayer>) => {
      updateEditorCutStyles((st) => ({
        ...st,
        memeLayers: st.memeLayers.map((l) =>
          l.id === id ? ({ ...l, ...patch } as MemeOverlayLayer) : l
        ),
      }));
    },
    [updateEditorCutStyles]
  );

  const handleEditorDeleteLayer = useCallback(
    (id: string) => {
      updateEditorCutStyles((st) => ({
        ...st,
        memeLayers: st.memeLayers.filter((l) => l.id !== id),
      }));
      setSelectedLayerId((prev) => (prev === id ? null : prev));
    },
    [updateEditorCutStyles]
  );

  const handleEditorClearLayers = useCallback(() => {
    updateEditorCutStyles((st) => ({ ...st, memeLayers: [] }));
    setSelectedLayerId(null);
    notify(
      'info',
      editTarget === 'all'
        ? '전체 컷의 추가 문구·스티커를 비웠습니다.'
        : `${editTarget + 1}번 컷의 추가 문구·스티커를 비웠습니다.`
    );
  }, [editTarget, notify, updateEditorCutStyles]);

  const handleCopyActiveCutStyleToAll = useCallback(() => {
    const snapshot = cloneStyle(editorActiveStyle);
    setCuts((prev) =>
      prev.map((cut) => (cut ? { ...cut, style: cloneStyle(snapshot) } : null))
    );
    notify('success', '현재 컷의 배경·짤·문구 스타일을 모든 컷에 복사했습니다!');
  }, [editorActiveStyle, notify]);

  // 나만의 짤 템플릿 저장·불러오기 (촬영/편집 모드 모두 현재 활성 스타일 기준)
  const handleSaveTemplate = useCallback(
    (name: string, overwriteId?: string | null) => {
      const sourceStyle = appMode === 'editor' ? editorActiveStyle : liveStyle;
      const snapshotLayers = sourceStyle.memeLayers.map((l) => ({ ...l }));
      const snapshotFields = { ...sourceStyle.memeFields };

      if (overwriteId) {
        setSavedTemplates((prev) =>
          prev.map((tpl) =>
            tpl.id === overwriteId
              ? {
                  ...tpl,
                  name: name || tpl.name,
                  baseBackgroundId: sourceStyle.backgroundId,
                  customBgId: sourceStyle.customBgId,
                  memeFields: snapshotFields,
                  layers: snapshotLayers,
                }
              : tpl
          )
        );
        notify('success', '내 짤 템플릿 수정 사항을 저장했습니다!');
        return;
      }

      const newTpl: CustomMemeTemplate = {
        id: `tpl-${Date.now()}`,
        name,
        baseBackgroundId: sourceStyle.backgroundId,
        customBgId: sourceStyle.customBgId,
        memeFields: snapshotFields,
        layers: snapshotLayers,
      };
      setSavedTemplates((prev) => [newTpl, ...prev]);
      setActiveSavedTemplateId(newTpl.id);
      notify('success', `'${name}' 템플릿을 내 짤 목록에 추가했습니다!`);
    },
    [appMode, editorActiveStyle, liveStyle, notify]
  );

  const handleLoadTemplate = useCallback(
    (templateId: string) => {
      const tpl = savedTemplates.find((t) => t.id === templateId);
      if (!tpl) return;

      if (appMode === 'editor') {
        updateEditorCutStyles((st) => ({
          ...st,
          backgroundId: tpl.baseBackgroundId,
          customBgId: tpl.customBgId ?? st.customBgId,
          isSegmentationEnabled: true,
          memeFields: { ...tpl.memeFields },
          memeLayers: tpl.layers.map((l) => ({ ...l })),
        }));
      } else {
        setSelectedBackgroundId(tpl.baseBackgroundId);
        if (tpl.customBgId) setActiveCustomBgId(tpl.customBgId);
        setMemeFields({ ...tpl.memeFields });
        setMemeLayers(tpl.layers.map((l) => ({ ...l })));
        setIsSegmentationEnabled(true);
      }

      setActiveSavedTemplateId(tpl.id);
      setSelectedZoneKey(null);
      setSelectedLayerId(null);
      notify('info', `'${tpl.name}' 템플릿을 불러왔습니다.`);
    },
    [appMode, notify, savedTemplates, updateEditorCutStyles]
  );

  const handleDeleteTemplate = useCallback((templateId: string) => {
    setSavedTemplates((prev) => prev.filter((t) => t.id !== templateId));
    setActiveSavedTemplateId((prev) => (prev === templateId ? null : prev));
  }, []);

  const handleChangeCutCount = useCallback((nextCount: CutCount) => {
    setCutCount(nextCount);
    const matchingLayouts = getLayoutsByCutCount(nextCount);
    if (matchingLayouts.length > 0) {
      setSelectedLayoutId(matchingLayouts[0].id);
    }
    setCuts((prev) => Array.from({ length: nextCount }, (_, idx) => prev[idx] ?? null));
    setRetakeIndex((prev) => (prev !== null && prev < nextCount ? prev : null));
    setEditTarget((prev) => (typeof prev === 'number' && prev >= nextCount ? 0 : prev));
  }, []);

  const handleCycleCountdown = useCallback(() => {
    setCountdownSetting((prev) => (prev === 0 ? 3 : prev === 3 ? 5 : 0));
  }, []);

  const executeCapture = useCallback(
    (targetIndex: number) => {
      const frame = captureCurrentFrame();
      if (!frame) {
        notify('error', '카메라 프레임이 아직 준비되지 않았습니다. 잠시 후 다시 시도해 주세요.');
        return;
      }

      setIsFlashing(true);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => setIsFlashing(false), 380);

      if (soundEnabled) {
        playShutterSound();
      }

      const capturedStyle = cloneStyle(liveStyle);
      const newCut: CapturedCut = {
        id: `${Date.now()}-${targetIndex}`,
        rawDataUrl: frame.rawDataUrl,
        cutoutDataUrl: frame.cutoutDataUrl,
        capturedAt: Date.now(),
        style: capturedStyle,
      };

      const wasRetakingForEditor = returnToEditorAfterRetake;
      setRetakeIndex(null);
      setReturnToEditorAfterRetake(false);

      setCuts((prev) => {
        const next = [...prev];
        next[targetIndex] = newCut;

        const isAllFilled = next.length === cutCount && next.every(Boolean);
        if (isAllFilled) {
          if (autoAdvanceTimerRef.current !== null) {
            window.clearTimeout(autoAdvanceTimerRef.current);
          }
          autoAdvanceTimerRef.current = window.setTimeout(() => {
            setEditTarget(wasRetakingForEditor ? targetIndex : 0);
            setSelectedZoneKey(null);
            setSelectedLayerId(null);
            setAppMode('editor');
            notify(
              'success',
              wasRetakingForEditor
                ? `${targetIndex + 1}번 컷 재촬영이 반영되었습니다!`
                : `${cutCount}장 촬영 완료! 각 컷별로 배경·짤·문구를 자유롭게 수정해 보세요.`
            );
          }, 520);
        }
        return next;
      });
    },
    [captureCurrentFrame, cutCount, liveStyle, notify, returnToEditorAfterRetake, soundEnabled]
  );

  const triggerShoot = useCallback(() => {
    if (appMode !== 'capture') return;
    if (webcam.status !== 'ready') return;
    if (countdownValue !== null) return;

    if (activeSlotIndex === null) {
      notify('info', '모든 컷이 채워졌습니다. 다시 찍을 컷을 선택하거나 편집·저장으로 이동해 주세요.');
      return;
    }

    const targetIdx = activeSlotIndex;

    if (countdownSetting === 0) {
      executeCapture(targetIdx);
      return;
    }

    let remaining = countdownSetting;
    setCountdownValue(remaining);
    if (soundEnabled) {
      playCountdownBeep(remaining);
    }

    countdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        setCountdownValue(remaining);
        if (soundEnabled) {
          playCountdownBeep(remaining);
        }
      } else {
        clearCountdownTimer();
        executeCapture(targetIdx);
      }
    }, 1000);
  }, [
    activeSlotIndex,
    appMode,
    clearCountdownTimer,
    countdownSetting,
    countdownValue,
    executeCapture,
    notify,
    soundEnabled,
    webcam.status,
  ]);

  useSpacebar(triggerShoot, appMode === 'capture' && webcam.status === 'ready');

  const handleSelectRetake = useCallback(
    (index: number) => {
      clearCountdownTimer();
      setRetakeIndex(index);
      setReturnToEditorAfterRetake(false);
    },
    [clearCountdownTimer]
  );

  const handleRetakeFromEditor = useCallback(
    (index: number) => {
      clearCountdownTimer();
      const targetCut = cuts[index];
      // 재촬영 시 해당 컷의 스타일을 라이브 카메라에 불러와 일관성 유지
      if (targetCut) {
        setSelectedBackgroundId(targetCut.style.backgroundId);
        setActiveCustomBgId(targetCut.style.customBgId);
        setIsSegmentationEnabled(targetCut.style.isSegmentationEnabled);
        setMemeFields({ ...targetCut.style.memeFields });
        setMemeLayers(targetCut.style.memeLayers.map((l) => ({ ...l })));
      }
      setRetakeIndex(index);
      setReturnToEditorAfterRetake(true);
      setAppMode('capture');
      notify('info', `${index + 1}번 컷을 다시 촬영합니다. Space 또는 찰칵 버튼을 눌러주세요.`);
    },
    [clearCountdownTimer, cuts, notify]
  );

  const handleResetAllCuts = useCallback(() => {
    clearCountdownTimer();
    setCuts(Array.from({ length: cutCount }, () => null));
    setRetakeIndex(null);
    setReturnToEditorAfterRetake(false);
    notify('info', '모든 촬영 컷을 초기화했습니다.');
  }, [clearCountdownTimer, cutCount, notify]);

  return (
    <div className="bg-figjam-dots min-h-screen text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm shadow-violet-600/30">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="flex items-baseline gap-2">
              <h1 className="text-base font-black tracking-tight text-slate-900">누끼네컷</h1>
              <span className="hidden text-xs font-semibold text-slate-400 sm:inline">
                AI 포토부스 &amp; 짤 메이커
              </span>
            </div>
          </div>

          <div className="flex items-center rounded-full border border-slate-200 bg-slate-100/90 p-1">
            <button
              type="button"
              onClick={() => setAppMode('capture')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold transition ${
                appMode === 'capture'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              1. 촬영 ({filledCount}/{cutCount})
            </button>
            <button
              type="button"
              disabled={filledCount === 0}
              onClick={openEditorMode}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                appMode === 'editor'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              2. 컷별 편집 · 저장
            </button>
          </div>

          <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 md:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5" />
            서버 전송 없음 · 100% 브라우저 로컬 처리
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6">
        {appMode === 'capture' ? (
          <>
            <div className="grid grid-cols-1 gap-5 pb-28 lg:grid-cols-[minmax(0,1fr)_370px]">
              <section className="rounded-[24px] border border-slate-200/90 bg-white p-3.5 shadow-[0_14px_40px_rgba(15,23,42,0.07)]">
                <CameraStage
                  videoRef={webcam.videoRef}
                  canvasRef={previewCanvasRef}
                  webcamStatus={webcam.status}
                  webcamError={webcam.errorMessage}
                  devices={webcam.devices}
                  selectedDeviceId={webcam.selectedDeviceId}
                  onSelectDevice={webcam.selectDevice}
                  onRetryWebcam={webcam.retry}
                  segmentationStatus={segmentationStatus}
                  segmentationError={segmentationError}
                  isMirrored={isMirrored}
                  onToggleMirror={() => setIsMirrored((prev) => !prev)}
                  isSegmentationEnabled={isSegmentationEnabled}
                  onToggleSegmentation={() => setIsSegmentationEnabled((prev) => !prev)}
                  soundEnabled={soundEnabled}
                  onToggleSound={() => setSoundEnabled((prev) => !prev)}
                  countdownValue={countdownValue}
                  isFlashing={isFlashing}
                  activeSlotIndex={activeSlotIndex}
                  isRetaking={retakeIndex !== null}
                  onCancelCountdown={clearCountdownTimer}
                  backgroundPreset={backgroundPreset}
                  isZoneEditVisible={isZoneEditVisible}
                  onToggleZoneEditVisible={() => setIsZoneEditVisible((prev) => !prev)}
                  memeFields={memeFields}
                  onChangeMemeField={handleChangeMemeFieldLive}
                  onResetMemeField={handleResetMemeFieldLive}
                  memeLayers={memeLayers}
                  selectedZoneKey={selectedZoneKey}
                  onSelectZoneKey={(key) => {
                    setSelectedZoneKey(key);
                    if (key) setActiveTool('meme-editor');
                  }}
                  selectedLayerId={selectedLayerId}
                  onSelectLayerId={(id) => {
                    setSelectedLayerId(id);
                    if (id) setActiveTool('meme-editor');
                  }}
                  onUpdateLayer={handleUpdateLayerLive}
                  onDeleteLayer={handleDeleteLayerLive}
                />

                <FilmStripBar
                  cutCount={cutCount}
                  cuts={cuts}
                  activeSlotIndex={activeSlotIndex}
                  customBgItems={customBgItems}
                  onSelectRetake={handleSelectRetake}
                  onResetAll={handleResetAllCuts}
                  onProceedToEditor={openEditorMode}
                />
              </section>

              <div className="lg:sticky lg:top-[72px] lg:h-[calc(100vh-160px)]">
                <ControlPanel
                  activeTool={activeTool}
                  onSelectTool={handleSelectTool}
                  cutCount={cutCount}
                  onChangeCutCount={handleChangeCutCount}
                  selectedLayoutId={selectedLayoutId}
                  onSelectLayout={setSelectedLayoutId}
                  backgroundPreset={backgroundPreset}
                  selectedBackgroundId={selectedBackgroundId}
                  onSelectBackground={handleSelectBackgroundLive}
                  customBgItems={customBgItems}
                  activeCustomBgId={activeCustomBg?.id ?? null}
                  onSelectCustomBg={setActiveCustomBgId}
                  onUploadCustomBg={handleUploadCustomBg}
                  onPasteClipboardBg={() => void readClipboardImage('background')}
                  memeFields={memeFields}
                  onChangeMemeField={handleChangeMemeFieldLive}
                  onResetMemeField={handleResetMemeFieldLive}
                  selectedZoneKey={selectedZoneKey}
                  onSelectZoneKey={setSelectedZoneKey}
                  selectedLayerId={selectedLayerId}
                  onSelectLayerId={setSelectedLayerId}
                  selectedFrameId={selectedFrameId}
                  onSelectFrame={setSelectedFrameId}
                  isSegmentationEnabled={isSegmentationEnabled}
                  onToggleSegmentation={() => setIsSegmentationEnabled((prev) => !prev)}
                  onEnableSegmentation={() => setIsSegmentationEnabled(true)}
                  isMirrored={isMirrored}
                  onToggleMirror={() => setIsMirrored((prev) => !prev)}
                  countdownSetting={countdownSetting}
                  onChangeCountdown={setCountdownSetting}
                  soundEnabled={soundEnabled}
                  onToggleSound={() => setSoundEnabled((prev) => !prev)}
                  memeLayers={memeLayers}
                  onAddTextLayer={handleAddTextLayerLive}
                  onUpdateLayer={handleUpdateLayerLive}
                  onDeleteLayer={handleDeleteLayerLive}
                  onClearLayers={handleClearLayersLive}
                  onUploadStickerFile={handleUploadStickerFile}
                  onPasteStickerClipboard={() => void readClipboardImage('sticker')}
                  pasteTargetMode={pasteTargetMode}
                  onChangePasteTargetMode={setPasteTargetMode}
                  savedTemplates={savedTemplates}
                  activeSavedTemplateId={activeSavedTemplateId}
                  onSaveTemplate={handleSaveTemplate}
                  onLoadTemplate={handleLoadTemplate}
                  onDeleteTemplate={handleDeleteTemplate}
                />
              </div>
            </div>

            <FloatingToolDock
              activeTool={activeTool}
              onSelectTool={handleSelectTool}
              layerCount={memeLayers.length}
              countdownSetting={countdownSetting}
              onCycleCountdown={handleCycleCountdown}
              countdownValue={countdownValue}
              activeSlotIndex={activeSlotIndex}
              isRetaking={retakeIndex !== null}
              canShoot={webcam.status === 'ready' && activeSlotIndex !== null}
              onShoot={triggerShoot}
              filledCount={filledCount}
              cutCount={cutCount}
              onOpenEditor={openEditorMode}
            />
          </>
        ) : (
          <EditorView
            cutCount={cutCount}
            cuts={cuts}
            editTarget={editTarget}
            onChangeEditTarget={(target) => {
              setEditTarget(target);
              setSelectedZoneKey(null);
              setSelectedLayerId(null);
            }}
            activeCutStyle={editorActiveStyle}
            layout={layoutPreset}
            frame={framePreset}
            customBgItems={customBgItems}
            onSelectLayout={setSelectedLayoutId}
            onSelectFrame={setSelectedFrameId}
            onSelectBackground={handleEditorSelectBackground}
            onSelectCustomBg={handleEditorSelectCustomBg}
            onUploadCustomBg={handleUploadCustomBg}
            onPasteClipboardBg={() => void readClipboardImage('background')}
            onToggleSegmentation={handleEditorToggleSegmentation}
            onEnableSegmentation={handleEditorEnableSegmentation}
            onCopyActiveCutStyleToAll={handleCopyActiveCutStyleToAll}
            footerText={footerText}
            onChangeFooterText={setFooterText}
            showDate={showDate}
            onToggleShowDate={() => setShowDate((prev) => !prev)}
            onChangeMemeField={handleEditorChangeMemeField}
            onResetMemeField={handleEditorResetMemeField}
            selectedZoneKey={selectedZoneKey}
            onSelectZoneKey={setSelectedZoneKey}
            selectedLayerId={selectedLayerId}
            onSelectLayerId={setSelectedLayerId}
            onAddTextLayer={handleEditorAddTextLayer}
            onUpdateLayer={handleEditorUpdateLayer}
            onDeleteLayer={handleEditorDeleteLayer}
            onClearLayers={handleEditorClearLayers}
            onUploadStickerFile={handleUploadStickerFile}
            onPasteStickerClipboard={() => void readClipboardImage('sticker')}
            pasteTargetMode={pasteTargetMode}
            onChangePasteTargetMode={setPasteTargetMode}
            savedTemplates={savedTemplates}
            activeSavedTemplateId={activeSavedTemplateId}
            onSaveTemplate={handleSaveTemplate}
            onLoadTemplate={handleLoadTemplate}
            onDeleteTemplate={handleDeleteTemplate}
            onBackToCamera={() => setAppMode('capture')}
            onRetakeCut={handleRetakeFromEditor}
            onNotify={notify}
          />
        )}
      </main>

      <ToastContainer toasts={toasts} />
    </div>
  );
}

export default App;
