import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as DocumentPicker from 'expo-document-picker';
import { ScanFilterPreset, ScanPageLayout } from '../../core/file-types';
import { haptic } from '../../core/haptics';
import { useTheme } from '../../theme/ThemeContext';
import { useLayout } from '../../theme/useLayout';
import { RADIUS, SPACE, TYPE } from '../../theme/theme';
import { Button, IconButton, Segmented, TextField, Touchable } from '../ui/primitives';

export interface ScannedPageDraft {
  id: string;
  uri: string;
  name: string;
  rotation: number;
  filter: ScanFilterPreset;
  sizeBytes?: number;
}

interface PhotoToPdfStudioProps {
  visible: boolean;
  onClose: () => void;
  onCreatePdf: (opts: {
    title: string;
    pages: ScannedPageDraft[];
    layout: ScanPageLayout;
    exportImmediately?: boolean;
  }) => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

const FILTER_OPTIONS: { id: ScanFilterPreset; label: string }[] = [
  { id: 'magic', label: 'Magic Color' },
  { id: 'original', label: 'Original' },
  { id: 'bw', label: 'B&W Doc' },
  { id: 'grayscale', label: 'Grayscale' },
];

function defaultScanTitle(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = d.toLocaleDateString('en-US', { month: 'short' });
  const hh = String(d.getHours()).padStart(2, '0');
  const mn = String(d.getMinutes()).padStart(2, '0');
  return `Scan ${dd} ${mm} ${hh}-${mn}`;
}

export const PhotoToPdfStudio: React.FC<PhotoToPdfStudioProps> = ({
  visible,
  onClose,
  onCreatePdf,
  onNotify,
}) => {
  const theme = useTheme();
  const { isPhone } = useLayout();

  const [pages, setPages] = useState<ScannedPageDraft[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [title, setTitle] = useState(defaultScanTitle);
  const [layout, setLayout] = useState<ScanPageLayout>('a4');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (visible) {
      setTitle(defaultScanTitle());
    } else {
      setPages([]);
      setActiveIndex(0);
    }
  }, [visible]);

  const activePage = pages[Math.min(activeIndex, Math.max(0, pages.length - 1))];

  const appendImages = (incoming: { uri: string; name?: string | null; fileSize?: number }[]) => {
    if (!incoming.length) return;
    haptic('success');
    const created: ScannedPageDraft[] = incoming.map((img, i) => ({
      id: `scan-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      uri: img.uri,
      name: img.name || `Page_${pages.length + i + 1}.jpg`,
      rotation: 0,
      filter: activePage?.filter || 'magic',
      sizeBytes: img.fileSize,
    }));
    setPages((prev) => {
      const next = [...prev, ...created];
      setActiveIndex(prev.length);
      return next;
    });
  };

  const handleTakePhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        onNotify('Camera permission is needed to take photos', 'error');
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.88,
        allowsEditing: false,
      });
      if (res.canceled || !res.assets?.length) return;
      appendImages(
        res.assets.map((a, idx) => ({
          uri: a.uri,
          name: a.fileName || `Camera_${pages.length + idx + 1}.jpg`,
          fileSize: a.fileSize,
        }))
      );
    } catch {
      // On desktop web browsers without webcam capture, fall back to image picker
      handlePickFromFiles();
    }
  };

  const handlePickFromGallery = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        onNotify('Photo library permission is needed to select images', 'error');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        orderedSelection: true,
        quality: 0.88,
      });
      if (res.canceled || !res.assets?.length) return;
      appendImages(
        res.assets.map((a, idx) => ({
          uri: a.uri,
          name: a.fileName || `Photo_${pages.length + idx + 1}.jpg`,
          fileSize: a.fileSize,
        }))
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
        multiple: true,
      });
      if (res.canceled || !res.assets?.length) return;
      appendImages(
        res.assets.map((a, idx) => ({
          uri: a.uri,
          name: a.name || `Image_${pages.length + idx + 1}.jpg`,
          fileSize: a.size,
        }))
      );
    } catch {
      onNotify('Could not read selected image files', 'error');
    }
  };

  const handleRotateActive = async () => {
    if (!activePage) return;
    haptic('tap');
    try {
      const res = await ImageManipulator.manipulateAsync(
        activePage.uri,
        [{ rotate: 90 }],
        { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG }
      );
      setPages((prev) =>
        prev.map((p) => (p.id === activePage.id ? { ...p, uri: res.uri, rotation: 0 } : p))
      );
    } catch {
      setPages((prev) =>
        prev.map((p) =>
          p.id === activePage.id ? { ...p, rotation: (p.rotation + 90) % 360 } : p
        )
      );
    }
  };

  const handleMoveActive = (dir: -1 | 1) => {
    if (!activePage) return;
    const target = activeIndex + dir;
    if (target < 0 || target >= pages.length) return;
    haptic('select');
    setPages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(activeIndex, 1);
      next.splice(target, 0, moved);
      return next;
    });
    setActiveIndex(target);
  };

  const handleDeleteActive = () => {
    if (!activePage) return;
    haptic('warning');
    setPages((prev) => {
      const next = prev.filter((p) => p.id !== activePage.id);
      setActiveIndex((idx) => Math.max(0, Math.min(idx, next.length - 1)));
      return next;
    });
  };

  const handleSetFilter = (filter: ScanFilterPreset, applyAll = false) => {
    haptic('select');
    if (applyAll) {
      setPages((prev) => prev.map((p) => ({ ...p, filter })));
    } else if (activePage) {
      setPages((prev) =>
        prev.map((p) => (p.id === activePage.id ? { ...p, filter } : p))
      );
    }
  };

  const submitPdf = async (exportImmediately: boolean) => {
    if (!pages.length || busy) return;
    setBusy(true);
    try {
      await onCreatePdf({
        title: title.trim() || defaultScanTitle(),
        pages,
        layout,
        exportImmediately,
      });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
        {/* Header Bar */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: SPACE.lg,
            paddingVertical: SPACE.md,
            backgroundColor: theme.card,
            borderBottomWidth: 1,
            borderBottomColor: theme.border,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <IconButton icon="x" onPress={onClose} accessibilityLabel="Close scanner" />
            <View>
              <Text style={[TYPE.headline, { color: theme.text }]}>Photos to PDF</Text>
              <Text style={[TYPE.caption, { color: theme.muted }]}>
                {pages.length === 0
                  ? 'Snap camera photos or pick gallery images'
                  : `${pages.length} ${pages.length === 1 ? 'page' : 'pages'} ready`}
              </Text>
            </View>
          </View>

          {pages.length > 0 ? (
            <Button
              label={busy ? 'Building…' : 'Create PDF'}
              icon="check"
              size="sm"
              loading={busy}
              onPress={() => submitPdf(false)}
            />
          ) : null}
        </View>

        {pages.length === 0 ? (
          /* Empty State — Clear CamScanner Entry */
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
                  width: 60,
                  height: 60,
                  borderRadius: RADIUS.lg,
                  backgroundColor: theme.accentSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Feather name="camera" size={26} color={theme.accentText} />
              </View>

              <Text style={[TYPE.title, { color: theme.text, textAlign: 'center' }]}>
                Scan pages into a PDF
              </Text>
              <Text style={[TYPE.callout, { color: theme.subtext, textAlign: 'center', lineHeight: 20 }]}>
                Take photos with your camera or select multiple images from your phone, reorder or rotate pages, apply crisp document filters, and save offline as one PDF.
              </Text>

              <View style={{ width: '100%', gap: SPACE.sm, marginTop: SPACE.sm }}>
                {Platform.OS !== 'web' ? (
                  <Button
                    label="Take photo with Camera"
                    icon="camera"
                    size="lg"
                    fullWidth
                    onPress={handleTakePhoto}
                  />
                ) : null}
                <Button
                  label="Choose photos from Gallery"
                  icon="image"
                  variant={Platform.OS === 'web' ? 'primary' : 'secondary'}
                  size="lg"
                  fullWidth
                  onPress={handlePickFromGallery}
                />
                <Button
                  label="Browse image files"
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
          /* Multi-page Scanner Workbench */
          <View style={{ flex: 1 }}>
            {/* Center Preview Stage */}
            <View
              style={{
                flex: 1,
                backgroundColor: theme.sunken,
                justifyContent: 'center',
                alignItems: 'center',
                padding: SPACE.lg,
              }}
            >
              {activePage ? (
                <View
                  style={{
                    width: '100%',
                    height: '100%',
                    maxWidth: 460,
                    backgroundColor: '#FFFFFF',
                    borderRadius: RADIUS.md,
                    overflow: 'hidden',
                    borderWidth: 1,
                    borderColor: theme.border,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Image
                    source={{ uri: activePage.uri }}
                    resizeMode="contain"
                    style={{
                      width: '100%',
                      height: '100%',
                      transform: activePage.rotation
                        ? [{ rotate: `${activePage.rotation}deg` }]
                        : undefined,
                    }}
                  />
                  {/* Filter tone preview indicator overlay */}
                  {activePage.filter === 'bw' || activePage.filter === 'grayscale' ? (
                    <View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor:
                          activePage.filter === 'bw'
                            ? 'rgba(255,255,255,0.16)'
                            : 'rgba(100,116,139,0.14)',
                      }}
                    />
                  ) : null}

                  {/* Clean page counter chip */}
                  <View
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: RADIUS.pill,
                      backgroundColor: 'rgba(15, 23, 42, 0.78)',
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' }}>
                      Page {activeIndex + 1} / {pages.length} ·{' '}
                      {FILTER_OPTIONS.find((f) => f.id === activePage.filter)?.label}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>

            {/* Bottom Controls Panel */}
            <View
              style={{
                backgroundColor: theme.card,
                borderTopWidth: 1,
                borderTopColor: theme.border,
                paddingHorizontal: SPACE.lg,
                paddingTop: SPACE.md,
                paddingBottom: SPACE.lg,
                gap: SPACE.md,
              }}
            >
              {/* Page actions + Enhancement filters */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6, alignItems: 'center' }}
              >
                <Button label="Rotate" icon="rotate-cw" size="sm" variant="secondary" onPress={handleRotateActive} />
                <IconButton
                  icon="chevron-left"
                  size={34}
                  variant="outline"
                  disabled={activeIndex === 0}
                  onPress={() => handleMoveActive(-1)}
                  accessibilityLabel="Move page left"
                />
                <IconButton
                  icon="chevron-right"
                  size={34}
                  variant="outline"
                  disabled={activeIndex >= pages.length - 1}
                  onPress={() => handleMoveActive(1)}
                  accessibilityLabel="Move page right"
                />
                <IconButton
                  icon="trash-2"
                  size={34}
                  variant="outline"
                  color={theme.danger}
                  onPress={handleDeleteActive}
                  accessibilityLabel="Delete page"
                />
                <View style={{ width: 1, height: 22, backgroundColor: theme.border, marginHorizontal: 4 }} />
                {FILTER_OPTIONS.map((opt) => {
                  const selected = activePage?.filter === opt.id;
                  return (
                    <Touchable
                      key={opt.id}
                      onPress={() => handleSetFilter(opt.id, true)}
                      style={{
                        height: 32,
                        paddingHorizontal: 12,
                        borderRadius: RADIUS.pill,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: selected ? theme.text : theme.cardAlt,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: selected ? theme.bg : theme.subtext,
                        }}
                      >
                        {opt.label}
                      </Text>
                    </Touchable>
                  );
                })}
              </ScrollView>

              {/* Page thumbnails strip + add more */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, alignItems: 'center' }}
              >
                {pages.map((p, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <Touchable
                      key={p.id}
                      onPress={() => setActiveIndex(idx)}
                      style={{
                        width: 50,
                        height: 64,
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
                          paddingHorizontal: 5,
                          paddingVertical: 1,
                          borderRadius: 4,
                          backgroundColor: active ? theme.accent : 'rgba(15,23,42,0.72)',
                        }}
                      >
                        <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '700' }}>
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
                      width: 54,
                      height: 64,
                      borderRadius: RADIUS.sm,
                      borderWidth: 1,
                      borderStyle: 'dashed',
                      borderColor: theme.borderStrong,
                      backgroundColor: theme.cardAlt,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 3,
                    }}
                  >
                    <Feather name="camera" size={16} color={theme.text} />
                    <Text style={{ fontSize: 10.5, fontWeight: '600', color: theme.subtext }}>Camera</Text>
                  </Touchable>
                ) : null}

                <Touchable
                  onPress={handlePickFromGallery}
                  style={{
                    width: 54,
                    height: 64,
                    borderRadius: RADIUS.sm,
                    borderWidth: 1,
                    borderStyle: 'dashed',
                    borderColor: theme.borderStrong,
                    backgroundColor: theme.cardAlt,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                  }}
                >
                  <Feather name="plus" size={16} color={theme.text} />
                  <Text style={{ fontSize: 10.5, fontWeight: '600', color: theme.subtext }}>Photos</Text>
                </Touchable>
              </ScrollView>

              {/* Document Title + Layout row */}
              <View style={{ flexDirection: isPhone ? 'column' : 'row', gap: SPACE.sm }}>
                <TextField
                  value={title}
                  onChangeText={setTitle}
                  placeholder="PDF filename"
                  icon="file-text"
                  style={!isPhone ? { flex: 1 } : undefined}
                />
                <Segmented<ScanPageLayout>
                  value={layout}
                  onChange={setLayout}
                  style={{ width: isPhone ? undefined : 210 }}
                  options={[
                    { value: 'a4', label: 'A4 Sheet' },
                    { value: 'full', label: 'Full Page' },
                  ]}
                />
              </View>

              {/* Save & Export CTAs */}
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
                  label={busy ? 'Exporting…' : 'Save & Share PDF'}
                  icon={busy ? undefined : 'share'}
                  flex
                  loading={busy}
                  onPress={() => submitPdf(true)}
                />
              </View>
            </View>
          </View>
        )}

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
            <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '600' }}>
              Generating PDF…
            </Text>
          </View>
        ) : null}
      </SafeAreaView>
    </Modal>
  );
};
