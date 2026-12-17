import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import {
  ScanFilterPreset,
  ScanPageLayout,
  ScanQualityPreset,
} from '../../core/file-types';
import { exportAndShareImageFile } from '../../core/format-converter';
import { haptic } from '../../core/haptics';
import { useTheme } from '../../theme/ThemeContext';
import { useLayout } from '../../theme/useLayout';
import { MONO_FONT, RADIUS, SPACE, TYPE } from '../../theme/theme';
import {
  Button,
  IconButton,
  Segmented,
  TextField,
  Touchable,
} from '../ui/primitives';
import {
  QuadPoint,
  ScannerWorkbenchHandle,
  ScannerWorkbenchView,
} from './ScannerWorkbenchView';
import { SignaturePadModal } from './SignaturePadModal';

import { fontWeightStyle } from '../../theme/theme';
export interface ScannedPageDraft {
  id: string;
  /** Latest pixel-baked JPEG data URI (or raw URI before first bake) */
  uri: string;
  /** Original un-cropped image URI for non-destructive re-cropping */
  rawUri: string;
  name: string;
  rotation: number;
  filter: ScanFilterPreset;
  brightness: number;
  contrast: number;
  quad?: QuadPoint[];
  signatureUri?: string | null;
  ocrText?: string;
  sizeBytes?: number;
  baked?: boolean;
}

interface PhotoToPdfStudioProps {
  visible: boolean;
  onClose: () => void;
  onCreatePdf: (opts: {
    title: string;
    pages: ScannedPageDraft[];
    layout: ScanPageLayout;
    quality?: ScanQualityPreset;
    exportImmediately?: boolean;
  }) => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

const FILTER_OPTIONS: { id: ScanFilterPreset; label: string }[] = [
  { id: 'magic', label: 'Magic Color' },
  { id: 'bw', label: 'B&W Sharp' },
  { id: 'lighten', label: 'Lighten' },
  { id: 'grayscale', label: 'Grayscale' },
  { id: 'original', label: 'Original' },
];

const QUALITY_OPTIONS: { id: ScanQualityPreset; label: string; hint: string }[] = [
  { id: 'small', label: 'Small', hint: 'Compact' },
  { id: 'medium', label: 'Medium', hint: 'Balanced' },
  { id: 'hd', label: 'HD', hint: 'Max clarity' },
];

function defaultScanTitle(isIdCard = false): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = d.toLocaleDateString('en-US', { month: 'short' });
  const hh = String(d.getHours()).padStart(2, '0');
  const mn = String(d.getMinutes()).padStart(2, '0');
  return `${isIdCard ? 'ID Card' : 'Scan'} ${dd} ${mm} ${hh}-${mn}`;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function makeDraft(
  img: { uri: string; name?: string | null; fileSize?: number },
  idx: number,
  defaultFilter: ScanFilterPreset
): ScannedPageDraft {
  return {
    id: `scan-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    uri: img.uri,
    rawUri: img.uri,
    name: img.name || `Page_${idx + 1}.jpg`,
    rotation: 0,
    filter: defaultFilter,
    brightness: 0,
    contrast: 0,
    sizeBytes: img.fileSize,
    baked: false,
  };
}

export const PhotoToPdfStudio: React.FC<PhotoToPdfStudioProps> = ({
  visible,
  onClose,
  onCreatePdf,
  onNotify,
}) => {
  const theme = useTheme();
  const { isPhone } = useLayout();
  const workbenchRef = useRef<ScannerWorkbenchHandle>(null);

  // Studio top-level mode: standard multi-page document vs 2-sided ID card on 1 A4 sheet
  const [scanMode, setScanMode] = useState<'doc' | 'idcard'>('doc');

  // Document pages state
  const [pages, setPages] = useState<ScannedPageDraft[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  // ID Card 2-sided state
  const [idFront, setIdFront] = useState<ScannedPageDraft | null>(null);
  const [idBack, setIdBack] = useState<ScannedPageDraft | null>(null);
  const [idSlot, setIdSlot] = useState<'front' | 'back' | 'preview'>('front');
  const [idComposed, setIdComposed] = useState<{
    dataUrl: string;
    sizeBytes: number;
  } | null>(null);

  // Stage interaction mode & drawers
  const [stageMode, setStageMode] = useState<'crop' | 'enhance'>('enhance');
  const [activeDrawer, setActiveDrawer] = useState<
    'none' | 'adjust' | 'ocr' | 'options'
  >('none');
  const [sigModalOpen, setSigModalOpen] = useState(false);

  // Output metadata
  const [title, setTitle] = useState(() => defaultScanTitle(false));
  const [layout, setLayout] = useState<ScanPageLayout>('a4');
  const [quality, setQuality] = useState<ScanQualityPreset>('hd');

  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState('Processing…');
  const [ocrBusy, setOcrBusy] = useState(false);

  useEffect(() => {
    if (visible) {
      setScanMode('doc');
      setTitle(defaultScanTitle(false));
      setStageMode('enhance');
      setActiveDrawer('none');
      setIdFront(null);
      setIdBack(null);
      setIdSlot('front');
      setIdComposed(null);
    } else {
      setPages([]);
      setActiveIndex(0);
      setIdFront(null);
      setIdBack(null);
      setIdComposed(null);
      setActiveDrawer('none');
    }
  }, [visible]);

  const safeIdx = Math.min(activeIndex, Math.max(0, pages.length - 1));
  const activeDocPage = pages[safeIdx];
  const activePage: ScannedPageDraft | null =
    scanMode === 'doc'
      ? activeDocPage || null
      : idSlot === 'front'
      ? idFront
      : idSlot === 'back'
      ? idBack
      : null;

  const updateCurrentPage = (
    updater: (prev: ScannedPageDraft) => ScannedPageDraft
  ) => {
    if (scanMode === 'doc') {
      if (!activeDocPage) return;
      setPages((prev) =>
        prev.map((p, i) => (i === safeIdx ? updater(p) : p))
      );
    } else if (idSlot === 'front' && idFront) {
      setIdFront((prev) => (prev ? updater(prev) : null));
      setIdComposed(null);
    } else if (idSlot === 'back' && idBack) {
      setIdBack((prev) => (prev ? updater(prev) : null));
      setIdComposed(null);
    }
  };

  // Quietly bake current page after filter/slider/crop edits settle so thumbnail & KB readout stay accurate
  useEffect(() => {
    if (!visible || !activePage || stageMode === 'crop') return;
    const t = setTimeout(async () => {
      try {
        const res = await workbenchRef.current?.bakeOutput(quality);
        if (!res?.dataUrl) return;
        updateCurrentPage((p) => ({
          ...p,
          uri: res.dataUrl,
          sizeBytes: res.sizeBytes,
          quad: res.quad.length === 4 ? res.quad : p.quad,
          baked: true,
        }));
      } catch {
        // ignore transient preview bake cancellation
      }
    }, 420);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    visible,
    activePage?.id,
    activePage?.filter,
    activePage?.brightness,
    activePage?.contrast,
    activePage?.signatureUri,
    stageMode,
    quality,
  ]);

  /* ---------------- Image Capture & Import ---------------- */
  const ingestAssets = (
    incoming: { uri: string; name?: string | null; fileSize?: number }[],
    fromCamera: boolean
  ) => {
    if (!incoming.length) return;
    haptic('success');

    if (scanMode === 'idcard') {
      const targetSlot =
        idSlot === 'preview' ? (!idFront ? 'front' : 'back') : idSlot;
      const first = makeDraft(incoming[0], targetSlot === 'front' ? 0 : 1, 'magic');
      if (targetSlot === 'front') {
        setIdFront(first);
        setIdSlot('front');
        if (incoming[1]) {
          setIdBack(makeDraft(incoming[1], 1, 'magic'));
        }
      } else {
        setIdBack(first);
        setIdSlot('back');
      }
      setIdComposed(null);
      setStageMode('crop');
      return;
    }

    const inheritedFilter = activeDocPage?.filter || 'magic';
    const created = incoming.map((img, i) =>
      makeDraft(img, pages.length + i, inheritedFilter)
    );
    setPages((prev) => {
      const next = [...prev, ...created];
      setActiveIndex(prev.length);
      return next;
    });
    // Single photo capture opens 4-corner perspective crop right away like CamScanner
    setStageMode(fromCamera || incoming.length === 1 ? 'crop' : 'enhance');
    setActiveDrawer('none');
  };

  const handleTakePhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        onNotify('Camera permission is required to scan pages', 'error');
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.92,
        allowsEditing: false,
      });
      if (res.canceled || !res.assets?.length) return;
      ingestAssets(
        res.assets.map((a, idx) => ({
          uri: a.uri,
          name: a.fileName || `Camera_${pages.length + idx + 1}.jpg`,
          fileSize: a.fileSize,
        })),
        true
      );
    } catch {
      handlePickFromFiles();
    }
  };

  const handlePickFromGallery = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        onNotify('Photo library permission is required to pick images', 'error');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: scanMode === 'doc',
        orderedSelection: true,
        quality: 0.92,
      });
      if (res.canceled || !res.assets?.length) return;
      ingestAssets(
        res.assets.map((a, idx) => ({
          uri: a.uri,
          name: a.fileName || `Photo_${pages.length + idx + 1}.jpg`,
          fileSize: a.fileSize,
        })),
        false
      );
    } catch {
      handlePickFromFiles();
    }
  };

  const handlePickFromFiles = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        copyToCacheDirectory: true,
        multiple: scanMode === 'doc',
      });
      if (res.canceled || !res.assets?.length) return;
      ingestAssets(
        res.assets.map((a, idx) => ({
          uri: a.uri,
          name: a.name || `Image_${pages.length + idx + 1}.jpg`,
          fileSize: a.size,
        })),
        false
      );
    } catch {
      onNotify('Could not read selected image files', 'error');
    }
  };

  /* ---------------- Active Page Operations ---------------- */
  const bakeActiveNow = async (): Promise<ScannedPageDraft | null> => {
    if (!activePage) return null;
    try {
      const res = await workbenchRef.current?.bakeOutput(quality);
      if (res?.dataUrl) {
        const updated: ScannedPageDraft = {
          ...activePage,
          uri: res.dataUrl,
          sizeBytes: res.sizeBytes,
          quad: res.quad.length === 4 ? res.quad : activePage.quad,
          baked: true,
        };
        updateCurrentPage(() => updated);
        return updated;
      }
    } catch {
      // fall back to existing uri
    }
    return activePage;
  };

  const handleSwitchPage = async (nextIdx: number) => {
    if (nextIdx === safeIdx || nextIdx < 0 || nextIdx >= pages.length) return;
    if (stageMode === 'crop') setStageMode('enhance');
    await bakeActiveNow();
    haptic('select');
    setActiveIndex(nextIdx);
  };

  const handleRotate = () => {
    if (!activePage) return;
    haptic('tap');
    workbenchRef.current?.quadAction('rotate90');
    updateCurrentPage((p) => ({ ...p, baked: false }));
  };

  const handleMoveActive = (dir: -1 | 1) => {
    if (scanMode !== 'doc' || !activeDocPage) return;
    const target = safeIdx + dir;
    if (target < 0 || target >= pages.length) return;
    haptic('select');
    setPages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(safeIdx, 1);
      next.splice(target, 0, moved);
      return next;
    });
    setActiveIndex(target);
  };

  const handleDeleteActive = () => {
    haptic('warning');
    if (scanMode === 'idcard') {
      if (idSlot === 'front') setIdFront(null);
      else if (idSlot === 'back') setIdBack(null);
      setIdComposed(null);
      return;
    }
    if (!activeDocPage) return;
    setPages((prev) => {
      const next = prev.filter((p) => p.id !== activeDocPage.id);
      setActiveIndex((idx) => Math.max(0, Math.min(idx, next.length - 1)));
      return next;
    });
  };

  const handleSelectFilter = (preset: ScanFilterPreset, applyAll = false) => {
    haptic('select');
    if (scanMode === 'doc' && applyAll) {
      setPages((prev) =>
        prev.map((p, idx) => ({
          ...p,
          filter: preset,
          baked: idx === safeIdx ? p.baked : false,
        }))
      );
      onNotify(`Applied ${FILTER_OPTIONS.find((f) => f.id === preset)?.label} to all ${pages.length} pages`, 'info');
    } else {
      updateCurrentPage((p) => ({ ...p, filter: preset, baked: false }));
    }
  };

  /* ---------------- Offline Optical OCR ---------------- */
  const handleRunOcr = async () => {
    if (!activePage || ocrBusy) return;
    setActiveDrawer('ocr');
    setOcrBusy(true);
    try {
      const recognized = await workbenchRef.current?.runOcr();
      const text = (recognized || '').trim();
      updateCurrentPage((p) => ({ ...p, ocrText: text }));
      if (text) {
        haptic('success');
        onNotify(`Extracted ${text.split(/\s+/).length} words offline`, 'success');
      } else {
        onNotify('No clear printed text detected — try cropping closer', 'info');
      }
    } catch {
      onNotify('Offline OCR could not read this image', 'error');
    } finally {
      setOcrBusy(false);
    }
  };

  const handleCopyOcr = async () => {
    const txt = activePage?.ocrText?.trim();
    if (!txt) return;
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(txt);
        onNotify('Copied OCR text to clipboard', 'success');
        return;
      }
    } catch {
      // fallback notification
    }
    onNotify('OCR text attached to page — ready for PDF & Word export', 'success');
  };

  /* ---------------- ID Card A4 Composition ---------------- */
  const buildIdCardSheet = async (): Promise<{
    dataUrl: string;
    sizeBytes: number;
  } | null> => {
    if (!idFront && !idBack) return null;
    setBusy(true);
    setBusyLabel('Composing 2-sided A4 ID sheet…');
    try {
      let fUri = idFront?.uri || null;
      let bUri = idBack?.uri || null;

      // Bake currently open slot first
      if (idSlot === 'front' && idFront) {
        const b = await bakeActiveNow();
        fUri = b?.uri || fUri;
      } else if (idSlot === 'back' && idBack) {
        const b = await bakeActiveNow();
        bUri = b?.uri || bUri;
      }

      // Ensure unbaked opposite card side also gets pixel filter baked
      if (idFront && !idFront.baked && idSlot !== 'front' && workbenchRef.current) {
        const r = await workbenchRef.current.processRawImage(
          idFront.rawUri,
          idFront.filter,
          quality,
          idFront.brightness,
          idFront.contrast
        );
        fUri = r.dataUrl;
        setIdFront((prev) => (prev ? { ...prev, uri: r.dataUrl, sizeBytes: r.sizeBytes, baked: true } : null));
      }
      if (idBack && !idBack.baked && idSlot !== 'back' && workbenchRef.current) {
        const r = await workbenchRef.current.processRawImage(
          idBack.rawUri,
          idBack.filter,
          quality,
          idBack.brightness,
          idBack.contrast
        );
        bUri = r.dataUrl;
        setIdBack((prev) => (prev ? { ...prev, uri: r.dataUrl, sizeBytes: r.sizeBytes, baked: true } : null));
      }

      const composed = await workbenchRef.current?.composeIdCardA4(
        fUri,
        bUri,
        quality
      );
      if (composed?.dataUrl) {
        setIdComposed(composed);
        return composed;
      }
      return null;
    } catch {
      onNotify('Could not compose ID card sheet', 'error');
      return null;
    } finally {
      setBusy(false);
    }
  };

  /* ---------------- Export as JPG or Multi-Page PDF ---------------- */
  const handleExportJpg = async () => {
    if (busy) return;
    setBusy(true);
    setBusyLabel('Saving enhanced JPG…');
    try {
      const cleanBase = (title.trim() || defaultScanTitle(scanMode === 'idcard')).replace(/\.pdf$/i, '');
      if (scanMode === 'idcard') {
        const sheet = idComposed || (await buildIdCardSheet());
        if (!sheet) return;
        const res = await exportAndShareImageFile(sheet.dataUrl, `${cleanBase}_ID_A4.jpg`);
        onNotify(res.message, res.success ? 'success' : 'error');
        return;
      }
      const baked = await bakeActiveNow();
      if (!baked) return;
      const res = await exportAndShareImageFile(
        baked.uri,
        `${cleanBase}_Page_${safeIdx + 1}.jpg`
      );
      onNotify(res.message, res.success ? 'success' : 'error');
    } finally {
      setBusy(false);
    }
  };

  const submitPdf = async (exportImmediately: boolean) => {
    if (busy) return;
    if (scanMode === 'idcard') {
      const sheet = await buildIdCardSheet();
      if (!sheet) return;
      setBusy(true);
      setBusyLabel(exportImmediately ? 'Exporting ID Card PDF…' : 'Saving ID Card PDF…');
      try {
        const combinedOcr = [idFront?.ocrText, idBack?.ocrText]
          .filter(Boolean)
          .join('\n\n');
        const singleA4Draft: ScannedPageDraft = {
          id: `idcard-${Date.now()}`,
          uri: sheet.dataUrl,
          rawUri: sheet.dataUrl,
          name: 'ID_Card_Front_Back.jpg',
          rotation: 0,
          filter: 'magic',
          brightness: 0,
          contrast: 0,
          ocrText: combinedOcr || undefined,
          sizeBytes: sheet.sizeBytes,
          baked: true,
        };
        await onCreatePdf({
          title: title.trim() || defaultScanTitle(true),
          pages: [singleA4Draft],
          layout: 'full',
          quality,
          exportImmediately,
        });
        onClose();
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!pages.length) return;
    setBusy(true);
    setBusyLabel(
      pages.length > 1
        ? `Enhancing ${pages.length} pages (${quality.toUpperCase()})…`
        : exportImmediately
        ? 'Generating & sharing PDF…'
        : 'Saving PDF to Folio…'
    );
    try {
      const latestActive = await bakeActiveNow();
      const finalPages: ScannedPageDraft[] = [];
      for (let i = 0; i < pages.length; i++) {
        const pg = i === safeIdx && latestActive ? latestActive : pages[i];
        if (!pg.baked && workbenchRef.current) {
          try {
            const r = await workbenchRef.current.processRawImage(
              pg.rawUri,
              pg.filter,
              quality,
              pg.brightness,
              pg.contrast
            );
            finalPages.push({
              ...pg,
              uri: r.dataUrl,
              sizeBytes: r.sizeBytes,
              baked: true,
            });
            continue;
          } catch {
            // keep pg as fallback
          }
        }
        finalPages.push(pg);
      }

      await onCreatePdf({
        title: title.trim() || defaultScanTitle(false),
        pages: finalPages,
        layout,
        quality,
        exportImmediately,
      });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const totalEstimatedBytes =
    scanMode === 'idcard'
      ? idComposed?.sizeBytes || (idFront?.sizeBytes || 0) + (idBack?.sizeBytes || 0)
      : pages.reduce((acc, p) => acc + (p.sizeBytes || 0), 0);

  const hasContent =
    scanMode === 'doc' ? pages.length > 0 : Boolean(idFront || idBack);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
        {/* ---------------- Top Studio Header ---------------- */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: SPACE.md,
            paddingVertical: SPACE.sm,
            backgroundColor: theme.card,
            borderBottomWidth: 1,
            borderBottomColor: theme.border,
            gap: 8,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
            <IconButton icon="x" size={36} onPress={onClose} accessibilityLabel="Close scanner" />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={[TYPE.subhead, { color: theme.text }]}>
                {scanMode === 'idcard' ? 'ID Card Scanner' : 'Document Scanner'}
              </Text>
              <Text numberOfLines={1} style={{ fontSize: 11.5, color: theme.muted }}>
                {!hasContent
                  ? 'Offline deskew, Magic Color & OCR'
                  : scanMode === 'idcard'
                  ? `${idFront ? 'Front ✓' : 'Front ○'} · ${idBack ? 'Back ✓' : 'Back ○'}${
                      totalEstimatedBytes ? ` · ~${formatBytes(totalEstimatedBytes)}` : ''
                    }`
                  : `${pages.length} ${pages.length === 1 ? 'page' : 'pages'} · ${quality.toUpperCase()}${
                      totalEstimatedBytes ? ` · ~${formatBytes(totalEstimatedBytes)}` : ''
                    }`}
              </Text>
            </View>
          </View>

          {/* Document vs ID Card Mode Switch */}
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: theme.cardAlt,
              borderRadius: RADIUS.pill,
              padding: 2,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            {(
              [
                { id: 'doc', label: 'Doc' },
                { id: 'idcard', label: 'ID Card' },
              ] as const
            ).map((m) => {
              const active = scanMode === m.id;
              return (
                <TouchableOpacity
                  key={m.id}
                  onPress={() => {
                    haptic('select');
                    setScanMode(m.id);
                    setStageMode('enhance');
                    setActiveDrawer('none');
                    setTitle(defaultScanTitle(m.id === 'idcard'));
                  }}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: RADIUS.pill,
                    backgroundColor: active ? theme.primaryBg : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11.5,
                      ...fontWeightStyle('700'),
                      color: active ? theme.primaryText : theme.subtext,
                    }}
                  >
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {hasContent && stageMode !== 'crop' ? (
            <Button
              label="Save"
              icon="check"
              size="sm"
              loading={busy}
              onPress={() => submitPdf(false)}
            />
          ) : null}
        </View>

        {/* ---------------- ID Card 2-Side Slot Selector Bar ---------------- */}
        {scanMode === 'idcard' ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingHorizontal: SPACE.md,
              paddingVertical: SPACE.sm,
              backgroundColor: theme.card,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            {(
              [
                { id: 'front', label: '1. Front Side', ready: Boolean(idFront) },
                { id: 'back', label: '2. Back Side', ready: Boolean(idBack) },
              ] as const
            ).map((slot) => {
              const active = idSlot === slot.id;
              return (
                <TouchableOpacity
                  key={slot.id}
                  onPress={async () => {
                    if (stageMode === 'crop') setStageMode('enhance');
                    await bakeActiveNow();
                    setIdSlot(slot.id);
                  }}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    paddingVertical: 8,
                    paddingHorizontal: 10,
                    borderRadius: RADIUS.md,
                    borderWidth: 1.5,
                    borderColor: active ? theme.accent : theme.border,
                    backgroundColor: active ? theme.accentSoft : theme.cardAlt,
                  }}
                >
                  <Feather
                    name={slot.ready ? 'check-circle' : 'credit-card'}
                    size={13}
                    color={
                      slot.ready
                        ? theme.success
                        : active
                        ? theme.accentText
                        : theme.subtext
                    }
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      ...fontWeightStyle('700'),
                      color: active ? theme.accentText : theme.text,
                    }}
                  >
                    {slot.label}
                  </Text>
                </TouchableOpacity>
              );
            })}

            {idFront || idBack ? (
              <TouchableOpacity
                onPress={async () => {
                  setStageMode('enhance');
                  setIdSlot('preview');
                  await buildIdCardSheet();
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  borderRadius: RADIUS.md,
                  borderWidth: 1.5,
                  borderColor: idSlot === 'preview' ? theme.accent : theme.border,
                  backgroundColor:
                    idSlot === 'preview' ? theme.primaryBg : theme.cardAlt,
                }}
              >
                <Feather
                  name="layout"
                  size={13}
                  color={idSlot === 'preview' ? theme.primaryText : theme.text}
                />
                <Text
                  style={{
                    fontSize: 12,
                    ...fontWeightStyle('700'),
                    color: idSlot === 'preview' ? theme.primaryText : theme.text,
                  }}
                >
                  A4 Preview
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        {/* ---------------- Empty Capture State vs Active Workbench ---------------- */}
        {!activePage && !(scanMode === 'idcard' && idSlot === 'preview' && idComposed) ? (
          <ScrollView
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'center',
              padding: SPACE.xl,
              maxWidth: 520,
              width: '100%',
              alignSelf: 'center',
              gap: SPACE.md,
            }}
          >
            <View
              style={{
                borderRadius: RADIUS.xl,
                borderWidth: 1,
                borderColor: theme.border,
                backgroundColor: theme.card,
                padding: SPACE.xl,
                alignItems: 'center',
                gap: SPACE.md,
              }}
            >
              <View
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: RADIUS.lg,
                  backgroundColor: theme.accentSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Feather
                  name={scanMode === 'idcard' ? 'credit-card' : 'maximize'}
                  size={25}
                  color={theme.accentText}
                />
              </View>

              <Text style={[TYPE.title, { color: theme.text, textAlign: 'center' }]}>
                {scanMode === 'idcard'
                  ? idSlot === 'front'
                    ? 'Scan ID Card — Front Side'
                    : 'Scan ID Card — Back Side'
                  : 'Pro Document Scanner'}
              </Text>
              <Text
                style={[
                  TYPE.callout,
                  { color: theme.subtext, textAlign: 'center', lineHeight: 20 },
                ]}
              >
                {scanMode === 'idcard'
                  ? 'Capture or choose the card photo, straighten its 4 corners with perspective deskew, and combine Front & Back onto one clean A4 page.'
                  : '4-corner perspective crop & straighten, Magic Color shadow removal, sharp B&W thresholding, hand-drawn ink signature, and 100% offline OCR.'}
              </Text>

              <View style={{ width: '100%', gap: SPACE.sm, marginTop: SPACE.xs }}>
                {Platform.OS !== 'web' ? (
                  <Button
                    label={
                      scanMode === 'idcard'
                        ? `Capture ${idSlot === 'front' ? 'Front' : 'Back'} with Camera`
                        : 'Scan with Camera'
                    }
                    icon="camera"
                    size="lg"
                    fullWidth
                    onPress={handleTakePhoto}
                  />
                ) : null}
                <Button
                  label={
                    scanMode === 'idcard'
                      ? `Pick ${idSlot === 'front' ? 'Front' : 'Back'} from Gallery`
                      : 'Import Photos from Gallery'
                  }
                  icon="image"
                  variant={Platform.OS === 'web' ? 'primary' : 'secondary'}
                  size="lg"
                  fullWidth
                  onPress={handlePickFromGallery}
                />
                <Button
                  label="Browse Image Files"
                  icon="folder"
                  variant="ghost"
                  size="md"
                  fullWidth
                  onPress={handlePickFromFiles}
                />
              </View>
            </View>
          </ScrollView>
        ) : (
          <View style={{ flex: 1 }}>
            {/* ---------------- Interactive Canvas Stage ---------------- */}
            <View style={{ flex: 1, backgroundColor: theme.sunken, position: 'relative' }}>
              {scanMode === 'idcard' && idSlot === 'preview' && idComposed ? (
                <View
                  style={{
                    flex: 1,
                    padding: SPACE.md,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Image
                    source={{ uri: idComposed.dataUrl }}
                    resizeMode="contain"
                    style={{
                      width: '100%',
                      height: '100%',
                      maxWidth: 420,
                      backgroundColor: '#FFFFFF',
                      borderRadius: RADIUS.sm,
                    }}
                  />
                </View>
              ) : activePage ? (
                <ScannerWorkbenchView
                  ref={workbenchRef}
                  pageId={activePage.id}
                  imageUri={activePage.rawUri}
                  mode={stageMode}
                  filter={activePage.filter}
                  brightness={activePage.brightness}
                  contrast={activePage.contrast}
                  quality={quality}
                  initialQuad={activePage.quad}
                  autoDetectOnLoad={!activePage.quad}
                  signatureUri={activePage.signatureUri}
                  onQuadChange={(q) =>
                    updateCurrentPage((p) => ({ ...p, quad: q, baked: false }))
                  }
                  onError={(msg) => onNotify(msg, 'error')}
                />
              ) : null}

              {/* Note: keep workbench mounted invisibly during ID A4 preview so composeIdCardA4 stays available */}
              {scanMode === 'idcard' && idSlot === 'preview' && (idFront || idBack) ? (
                <View style={{ width: 1, height: 1, opacity: 0, position: 'absolute' }}>
                  <ScannerWorkbenchView
                    ref={workbenchRef}
                    pageId={(idFront || idBack)!.id}
                    imageUri={(idFront || idBack)!.rawUri}
                    mode="enhance"
                    filter={(idFront || idBack)!.filter}
                    brightness={(idFront || idBack)!.brightness}
                    contrast={(idFront || idBack)!.contrast}
                    quality={quality}
                    initialQuad={(idFront || idBack)!.quad}
                  />
                </View>
              ) : null}

              {/* Floating status badge */}
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 10,
                  right: 12,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: RADIUS.pill,
                  backgroundColor: 'rgba(15, 23, 42, 0.78)',
                }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 11, ...fontWeightStyle('700') }}>
                  {stageMode === 'crop'
                    ? 'Drag 4 corners to straighten'
                    : scanMode === 'idcard' && idSlot === 'preview'
                    ? `A4 Front & Back · ${formatBytes(idComposed?.sizeBytes)}`
                    : `${
                        scanMode === 'doc'
                          ? `Page ${safeIdx + 1}/${pages.length}`
                          : idSlot === 'front'
                          ? 'Front Card'
                          : 'Back Card'
                      } · ${
                        FILTER_OPTIONS.find((f) => f.id === activePage?.filter)?.label || 'Magic'
                      }${activePage?.sizeBytes ? ` · ${formatBytes(activePage.sizeBytes)}` : ''}`}
                </Text>
              </View>
            </View>

            {/* ---------------- Bottom Control Deck ---------------- */}
            {stageMode === 'crop' ? (
              /* Dedicated 4-Corner Perspective Crop Toolbar */
              <View
                style={{
                  backgroundColor: theme.card,
                  borderTopWidth: 1,
                  borderTopColor: theme.border,
                  paddingHorizontal: SPACE.lg,
                  paddingVertical: SPACE.md,
                  gap: SPACE.sm,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8, alignItems: 'center' }}
                  >
                    <Button
                      label="Auto Edge"
                      icon="maximize"
                      size="sm"
                      variant="secondary"
                      onPress={() => {
                        haptic('tap');
                        workbenchRef.current?.quadAction('auto');
                      }}
                    />
                    <Button
                      label="Full"
                      icon="square"
                      size="sm"
                      variant="soft"
                      onPress={() => {
                        haptic('tap');
                        workbenchRef.current?.quadAction('full');
                      }}
                    />
                    <Button
                      label="Rotate 90°"
                      icon="rotate-cw"
                      size="sm"
                      variant="soft"
                      onPress={handleRotate}
                    />
                  </ScrollView>

                  <Button
                    label="Apply Crop"
                    icon="check"
                    size="md"
                    onPress={() => {
                      haptic('success');
                      setStageMode('enhance');
                    }}
                  />
                </View>
              </View>
            ) : (
              /* Full CamScanner Enhancement, OCR, Signature & Export Deck */
              <View
                style={{
                  backgroundColor: theme.card,
                  borderTopWidth: 1,
                  borderTopColor: theme.border,
                  paddingHorizontal: SPACE.md,
                  paddingTop: SPACE.sm,
                  paddingBottom: SPACE.md,
                  gap: SPACE.sm,
                }}
              >
                {/* Collapsible Drawer 1: Brightness & Contrast Fine-Tune */}
                {activeDrawer === 'adjust' && activePage ? (
                  <View
                    style={{
                      backgroundColor: theme.cardAlt,
                      borderRadius: RADIUS.md,
                      borderWidth: 1,
                      borderColor: theme.border,
                      padding: SPACE.sm,
                      gap: 8,
                    }}
                  >
                    {(
                      [
                        { key: 'brightness', label: 'Brightness', val: activePage.brightness },
                        { key: 'contrast', label: 'Contrast', val: activePage.contrast },
                      ] as const
                    ).map((ctrl) => (
                      <View
                        key={ctrl.key}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
                      >
                        <Text
                          style={{
                            width: 72,
                            fontSize: 12,
                            ...fontWeightStyle('600'),
                            color: theme.text,
                          }}
                        >
                          {ctrl.label}
                        </Text>
                        <IconButton
                          icon="minus"
                          size={28}
                          variant="outline"
                          onPress={() =>
                            updateCurrentPage((p) => ({
                              ...p,
                              [ctrl.key]: Math.max(-40, p[ctrl.key] - 8),
                              baked: false,
                            }))
                          }
                          accessibilityLabel={`Decrease ${ctrl.label}`}
                        />
                        <View
                          style={{
                            flex: 1,
                            height: 6,
                            borderRadius: 3,
                            backgroundColor: theme.border,
                            overflow: 'hidden',
                          }}
                        >
                          <View
                            style={{
                              width: `${((ctrl.val + 40) / 80) * 100}%`,
                              height: '100%',
                              backgroundColor: theme.accent,
                            }}
                          />
                        </View>
                        <IconButton
                          icon="plus"
                          size={28}
                          variant="outline"
                          onPress={() =>
                            updateCurrentPage((p) => ({
                              ...p,
                              [ctrl.key]: Math.min(40, p[ctrl.key] + 8),
                              baked: false,
                            }))
                          }
                          accessibilityLabel={`Increase ${ctrl.label}`}
                        />
                        <Text
                          style={{
                            width: 32,
                            textAlign: 'right',
                            fontFamily: MONO_FONT,
                            fontSize: 11.5,
                            color: theme.subtext,
                          }}
                        >
                          {ctrl.val > 0 ? `+${ctrl.val}` : ctrl.val}
                        </Text>
                      </View>
                    ))}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <TouchableOpacity
                        onPress={() =>
                          updateCurrentPage((p) => ({
                            ...p,
                            brightness: 0,
                            contrast: 0,
                            baked: false,
                          }))
                        }
                      >
                        <Text style={{ fontSize: 12, ...fontWeightStyle('600'), color: theme.accentText }}>
                          Reset sliders
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => setActiveDrawer('none')}>
                        <Text style={{ fontSize: 12, ...fontWeightStyle('600'), color: theme.subtext }}>
                          Done
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null}

                {/* Collapsible Drawer 2: Offline Optical OCR Text */}
                {activeDrawer === 'ocr' && activePage ? (
                  <View
                    style={{
                      backgroundColor: theme.cardAlt,
                      borderRadius: RADIUS.md,
                      borderWidth: 1,
                      borderColor: theme.border,
                      padding: SPACE.sm,
                      gap: 8,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Text style={{ fontSize: 12, ...fontWeightStyle('700'), color: theme.text }}>
                        Offline OCR Extracted Text
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        {activePage.ocrText ? (
                          <TouchableOpacity onPress={handleCopyOcr}>
                            <Text style={{ fontSize: 12, ...fontWeightStyle('700'), color: theme.accentText }}>
                              Copy
                            </Text>
                          </TouchableOpacity>
                        ) : null}
                        <TouchableOpacity onPress={handleRunOcr} disabled={ocrBusy}>
                          <Text style={{ fontSize: 12, ...fontWeightStyle('600'), color: theme.subtext }}>
                            {ocrBusy ? 'Scanning…' : 'Rescan'}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setActiveDrawer('none')}>
                          <Feather name="x" size={16} color={theme.muted} />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {ocrBusy ? (
                      <View style={{ paddingVertical: 18, alignItems: 'center', gap: 6 }}>
                        <ActivityIndicator size="small" color={theme.accent} />
                        <Text style={{ fontSize: 12, color: theme.muted }}>
                          Recognizing printed text offline…
                        </Text>
                      </View>
                    ) : (
                      <TextInput
                        multiline
                        value={activePage.ocrText || ''}
                        onChangeText={(txt) =>
                          updateCurrentPage((p) => ({ ...p, ocrText: txt }))
                        }
                        placeholder="Recognized text appears here and becomes searchable/editable in PDF & Word…"
                        placeholderTextColor={theme.muted}
                        style={{
                          fontFamily: MONO_FONT,
                          fontSize: 12,
                          lineHeight: 18,
                          color: theme.text,
                          backgroundColor: theme.card,
                          borderWidth: 1,
                          borderColor: theme.border,
                          borderRadius: RADIUS.sm,
                          padding: 8,
                          maxHeight: 110,
                          minHeight: 68,
                          textAlignVertical: 'top',
                        }}
                      />
                    )}
                  </View>
                ) : null}

                {/* Collapsible Drawer 3: Filename, Page Layout & Quality Compression */}
                {activeDrawer === 'options' ? (
                  <View
                    style={{
                      backgroundColor: theme.cardAlt,
                      borderRadius: RADIUS.md,
                      borderWidth: 1,
                      borderColor: theme.border,
                      padding: SPACE.sm,
                      gap: 8,
                    }}
                  >
                    <TextField
                      value={title}
                      onChangeText={setTitle}
                      placeholder="PDF document title"
                      icon="file-text"
                    />
                    <View
                      style={{
                        flexDirection: isPhone ? 'column' : 'row',
                        gap: 8,
                        alignItems: isPhone ? 'stretch' : 'center',
                      }}
                    >
                      {scanMode === 'doc' ? (
                        <Segmented<ScanPageLayout>
                          value={layout}
                          onChange={setLayout}
                          style={!isPhone ? { flex: 1 } : undefined}
                          options={[
                            { value: 'a4', label: 'A4 Margin' },
                            { value: 'full', label: 'Full Bleed' },
                          ]}
                        />
                      ) : null}
                      <Segmented<ScanQualityPreset>
                        value={quality}
                        onChange={(q) => {
                          setQuality(q);
                          setPages((prev) => prev.map((p) => ({ ...p, baked: false })));
                          setIdComposed(null);
                        }}
                        style={!isPhone ? { flex: 1 } : undefined}
                        options={QUALITY_OPTIONS.map((q) => ({
                          value: q.id,
                          label: q.label,
                        }))}
                      />
                    </View>
                  </View>
                ) : null}

                {/* Filter Presets Row */}
                {activePage ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6, alignItems: 'center' }}
                  >
                    {FILTER_OPTIONS.map((opt) => {
                      const selected = activePage.filter === opt.id;
                      return (
                        <Touchable
                          key={opt.id}
                          onPress={() => handleSelectFilter(opt.id, false)}
                          style={{
                            height: 31,
                            paddingHorizontal: 11,
                            borderRadius: RADIUS.pill,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: selected ? theme.primaryBg : theme.cardAlt,
                            borderWidth: 1,
                            borderColor: selected ? theme.primaryBg : theme.border,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              ...fontWeightStyle('600'),
                              color: selected ? theme.primaryText : theme.subtext,
                            }}
                          >
                            {opt.label}
                          </Text>
                        </Touchable>
                      );
                    })}

                    {scanMode === 'doc' && pages.length > 1 ? (
                      <Touchable
                        onPress={() => handleSelectFilter(activePage.filter, true)}
                        style={{
                          height: 31,
                          paddingHorizontal: 10,
                          borderRadius: RADIUS.pill,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: theme.accentSoft,
                          borderWidth: 1,
                          borderColor: theme.accent,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11.5,
                            ...fontWeightStyle('700'),
                            color: theme.accentText,
                          }}
                        >
                          Apply All
                        </Text>
                      </Touchable>
                    ) : null}
                  </ScrollView>
                ) : null}

                {/* Pro Action Tools Strip */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6, alignItems: 'center' }}
                >
                  {activePage ? (
                    <>
                      <Button
                        label="Crop"
                        icon="crop"
                        size="sm"
                        variant="secondary"
                        onPress={() => {
                          haptic('tap');
                          setActiveDrawer('none');
                          setStageMode('crop');
                        }}
                      />
                      <Button
                        label="Rotate"
                        icon="rotate-cw"
                        size="sm"
                        variant="secondary"
                        onPress={handleRotate}
                      />
                      <Button
                        label="Adjust"
                        icon="sliders"
                        size="sm"
                        variant={activeDrawer === 'adjust' ? 'primary' : 'secondary'}
                        onPress={() =>
                          setActiveDrawer((d) => (d === 'adjust' ? 'none' : 'adjust'))
                        }
                      />
                      <Button
                        label={activePage.signatureUri ? 'Clear Sign' : 'Sign'}
                        icon="edit-3"
                        size="sm"
                        variant={activePage.signatureUri ? 'primary' : 'secondary'}
                        onPress={() => {
                          if (activePage.signatureUri) {
                            updateCurrentPage((p) => ({
                              ...p,
                              signatureUri: null,
                              baked: false,
                            }));
                          } else {
                            setSigModalOpen(true);
                          }
                        }}
                      />
                      <Button
                        label="OCR"
                        icon="file-text"
                        size="sm"
                        variant={activeDrawer === 'ocr' ? 'primary' : 'secondary'}
                        onPress={handleRunOcr}
                      />
                    </>
                  ) : null}

                  <Button
                    label={`Quality: ${quality.toUpperCase()}`}
                    icon="settings"
                    size="sm"
                    variant={activeDrawer === 'options' ? 'primary' : 'soft'}
                    onPress={() =>
                      setActiveDrawer((d) => (d === 'options' ? 'none' : 'options'))
                    }
                  />

                  <Button
                    label="JPG"
                    icon="image"
                    size="sm"
                    variant="soft"
                    onPress={handleExportJpg}
                  />

                  {scanMode === 'doc' && pages.length > 1 ? (
                    <>
                      <IconButton
                        icon="chevron-left"
                        size={32}
                        variant="outline"
                        disabled={safeIdx === 0}
                        onPress={() => handleMoveActive(-1)}
                        accessibilityLabel="Move page earlier"
                      />
                      <IconButton
                        icon="chevron-right"
                        size={32}
                        variant="outline"
                        disabled={safeIdx >= pages.length - 1}
                        onPress={() => handleMoveActive(1)}
                        accessibilityLabel="Move page later"
                      />
                    </>
                  ) : null}

                  {activePage ? (
                    <IconButton
                      icon="trash-2"
                      size={32}
                      variant="outline"
                      color={theme.danger}
                      onPress={handleDeleteActive}
                      accessibilityLabel="Delete page"
                    />
                  ) : null}
                </ScrollView>

                {/* Multi-Page Thumbnails Strip (Document Mode) */}
                {scanMode === 'doc' ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8, alignItems: 'center' }}
                  >
                    {pages.map((p, idx) => {
                      const active = idx === safeIdx;
                      return (
                        <Touchable
                          key={p.id}
                          onPress={() => handleSwitchPage(idx)}
                          style={{
                            width: 46,
                            height: 60,
                            borderRadius: RADIUS.sm,
                            overflow: 'hidden',
                            borderWidth: 2,
                            borderColor: active ? theme.accent : theme.border,
                            backgroundColor: theme.cardAlt,
                          }}
                        >
                          <Image
                            source={{ uri: p.uri }}
                            resizeMode="cover"
                            style={{ width: '100%', height: '100%' }}
                          />
                          <View
                            style={{
                              position: 'absolute',
                              bottom: 2,
                              right: 2,
                              paddingHorizontal: 4,
                              paddingVertical: 1,
                              borderRadius: 4,
                              backgroundColor: active
                                ? theme.accent
                                : 'rgba(15,23,42,0.72)',
                            }}
                          >
                            <Text
                              style={{
                                color: '#FFFFFF',
                                fontSize: 9.5,
                                ...fontWeightStyle('700'),
                              }}
                            >
                              {idx + 1}
                            </Text>
                          </View>
                        </Touchable>
                      );
                    })}

                    {Platform.OS !== 'web' ? (
                      <Touchable
                        onPress={handleTakePhoto}
                        style={{
                          width: 50,
                          height: 60,
                          borderRadius: RADIUS.sm,
                          borderWidth: 1,
                          borderColor: theme.borderStrong,
                          backgroundColor: theme.cardAlt,
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 2,
                        }}
                      >
                        <Feather name="camera" size={15} color={theme.text} />
                        <Text style={{ fontSize: 10, ...fontWeightStyle('600'), color: theme.subtext }}>
                          + Cam
                        </Text>
                      </Touchable>
                    ) : null}

                    <Touchable
                      onPress={handlePickFromGallery}
                      style={{
                        width: 50,
                        height: 60,
                        borderRadius: RADIUS.sm,
                        borderWidth: 1,
                        borderColor: theme.borderStrong,
                        backgroundColor: theme.cardAlt,
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 2,
                      }}
                    >
                      <Feather name="plus" size={15} color={theme.text} />
                      <Text style={{ fontSize: 10, ...fontWeightStyle('600'), color: theme.subtext }}>
                        + Photo
                      </Text>
                    </Touchable>
                  </ScrollView>
                ) : null}

                {/* Primary Save & Share PDF Actions */}
                <View style={{ flexDirection: 'row', gap: SPACE.sm }}>
                  <Button
                    label="Save to Folio"
                    icon="check"
                    variant="secondary"
                    flex
                    disabled={busy}
                    onPress={() => submitPdf(false)}
                  />
                  <Button
                    label={busy ? 'Building…' : 'Save & Share PDF'}
                    icon={busy ? undefined : 'share'}
                    flex
                    loading={busy}
                    onPress={() => submitPdf(true)}
                  />
                </View>
              </View>
            )}
          </View>
        )}

        {/* Hand-Drawn Fountain-Pen Ink Signature Modal */}
        <SignaturePadModal
          visible={sigModalOpen}
          onClose={() => setSigModalOpen(false)}
          onSave={(pngDataUri) => {
            updateCurrentPage((p) => ({
              ...p,
              signatureUri: pngDataUri,
              baked: false,
            }));
            onNotify('Drag signature on page to position or resize', 'info');
          }}
        />

        {/* Full-Screen Busy Overlay */}
        {busy ? (
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: theme.overlay,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
            }}
          >
            <ActivityIndicator size="large" color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontSize: 14, ...fontWeightStyle('600') }}>
              {busyLabel}
            </Text>
          </View>
        ) : null}
      </SafeAreaView>
    </Modal>
  );
};
