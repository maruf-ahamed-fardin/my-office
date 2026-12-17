import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Platform,
  ScrollView,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono/500Medium';
import { JetBrainsMono_600SemiBold } from '@expo-google-fonts/jetbrains-mono/600SemiBold';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { UniversalFileItem, whenLabel } from './src/core/file-types';
import { CONVERTIBLE_TARGETS, ConvertibleTargetFormat } from './src/core/format-converter';
import {
  AppPreferences,
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
} from './src/core/persistence';
import { ToastAction, useWorkspace } from './src/state/useWorkspace';
import { haptic, setHapticsEnabled } from './src/core/haptics';
import { ThemeProvider } from './src/theme/ThemeContext';
import { useLayout } from './src/theme/useLayout';
import {
  DARK_SLATE_THEME,
  DAYLIGHT_PAPER_THEME,
  formatInk,
  NATIVE_FORMAT_PALETTE,
  SPACE,
  TYPE,
} from './src/theme/theme';
import { FormatEmblem } from './src/components/icons/FormatEmblem';
import { PreloaderSplash } from './src/components/layout/PreloaderSplash';
import { BottomTabBar, NavTabId, TAB_BAR_HEIGHT } from './src/components/layout/BottomTabBar';
import { SideNav } from './src/components/layout/SideNav';
import { UniversalViewerStage } from './src/components/engines/UniversalViewerStage';
import { PhotoToPdfStudio } from './src/components/scanner/PhotoToPdfStudio';
import { BottomSheet, SheetAction, Toast, ToastState } from './src/components/ui/overlays';
import { EASE_OUT_STRONG, useReduceMotion } from './src/components/ui/motion';
import { Button, Overline, TextField } from './src/components/ui/primitives';
import { DocScrollProvider, useDocScrollController } from './src/components/document/DocScroll';
import { PageIndicatorPill } from './src/components/document/PageStage';
import { fileMeta } from './src/components/files/FileItems';
import { HomeScreen } from './src/screens/HomeScreen';
import { FilesFilter, FilesScreen } from './src/screens/FilesScreen';
import { ToolsScreen } from './src/screens/ToolsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

/** Fades + lifts its children in on mount. Owns its value, so remounts are safe. */
const FadeIn: React.FC<{ children: React.ReactNode; style?: object }> = ({ children, style }) => {
  const reduceMotion = useReduceMotion();
  const v = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) {
      v.setValue(1);
      return;
    }
    Animated.timing(v, {
      toValue: 1,
      duration: 190,
      easing: EASE_OUT_STRONG,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [v, reduceMotion]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v,
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <Root />
    </SafeAreaProvider>
  );
}

const CREATE_OPTIONS: { format: ConvertibleTargetFormat; label: string; desc: string }[] = [
  { format: 'word', label: 'Document', desc: 'Write letters, reports and CVs' },
  { format: 'excel', label: 'Spreadsheet', desc: 'Track numbers with live formulas' },
  { format: 'pptx', label: 'Presentation', desc: 'Build a 16:9 slide deck' },
  { format: 'pdf', label: 'PDF', desc: 'Create a blank PDF page' },
];

function Root() {
  const systemScheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const { isPhone, navMode, gutter, contentMaxWidth } = layout;

  // Preload custom offline typography + icon fonts so nothing flashes unstyled
  const [fontsReady, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    JetBrainsMono_500Medium,
    JetBrainsMono_600SemiBold,
    ...Feather.font,
    ...MaterialCommunityIcons.font,
  });
  const [fontWaitOver, setFontWaitOver] = useState(false);
  useEffect(() => {
    // Never block the UI for long if a font is slow or fails to load
    const t = setTimeout(() => setFontWaitOver(true), 2500);
    return () => clearTimeout(t);
  }, []);
  const fontsLoaded = fontsReady || !!fontError || fontWaitOver;

  /* ---------------- Preferences & theme ---------------- */
  const [prefs, setPrefs] = useState<AppPreferences>(DEFAULT_PREFERENCES);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    loadPreferences().then((p) => {
      setPrefs(p);
      setHapticsEnabled(p.haptics);
      if (!p.showIntro) setShowSplash(false);
    });
  }, []);

  const updatePrefs = (patch: Partial<AppPreferences>) => {
    if (patch.haptics !== undefined) setHapticsEnabled(patch.haptics);
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  };

  const isDark =
    prefs.themePreference === 'system' ? systemScheme !== 'light' : prefs.themePreference === 'dark';
  const theme = isDark ? DARK_SLATE_THEME : DAYLIGHT_PAPER_THEME;

  /* ---------------- Toast ---------------- */
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback(
    (message: string, tone: ToastState['tone'] = 'success', action?: ToastAction) => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      const id = Date.now();
      setToast({
        id,
        message,
        tone,
        action: action
          ? {
              label: action.label,
              onPress: () => {
                if (toastTimer.current) clearTimeout(toastTimer.current);
                setToast(null);
                action.onPress();
              },
            }
          : undefined,
      });
      // Actionable toasts (e.g. Undo) stay long enough to react
      toastTimer.current = setTimeout(() => setToast(null), action ? 5000 : 2600);
    },
    []
  );

  /* ---------------- Navigation ---------------- */
  const [activeTab, setActiveTab] = useState<NavTabId>('home');
  const [editorOpen, setEditorOpen] = useState(false);
  // How the Files tab should open when reached from Home (search / starred)
  const [filesIntent, setFilesIntent] = useState<{ filter?: FilesFilter; focusSearch?: boolean } | null>(null);
  const goTab = (tab: NavTabId) => {
    if (tab !== activeTab || editorOpen) haptic('select');
    setEditorOpen(false);
    setFilesIntent(null);
    setActiveTab(tab);
  };
  const openFiles = (intent: { filter?: FilesFilter; focusSearch?: boolean }) => {
    goTab('files');
    setFilesIntent(intent);
  };

  // Lets the page canvas inside the editor follow and drive scrolling
  const docScroll = useDocScrollController();

  const ws = useWorkspace({
    notify,
    onOpen: () => {
      setEditorOpen(true);
      setCreateOpen(false);
      setScanOpen(false);
      setMoreFile(null);
    },
  });

  /* ---------------- Sheets ---------------- */
  const [createOpen, setCreateOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [moreFile, setMoreFile] = useState<UniversalFileItem | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [renameTarget, setRenameTarget] = useState<UniversalFileItem | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState('');

  const openCreate = () => {
    haptic('tap');
    setCreateOpen(true);
  };

  const splitName = (name: string): [string, string] => {
    const m = name.match(/^(.*?)(\.[^.\s]{1,8})$/);
    return m && m[1] ? [m[1], m[2]] : [name, ''];
  };

  const startRename = (f: UniversalFileItem) => {
    setMoreFile(null);
    setRenameValue(splitName(f.name)[0]);
    setRenameError('');
    // let the actions sheet close first
    setTimeout(() => setRenameTarget(f), 200);
  };

  const submitRename = () => {
    if (!renameTarget) return;
    if (!renameValue.trim()) {
      setRenameError('Name can’t be empty');
      haptic('warning');
      return;
    }
    if (/[\\/:*?"<>|]/.test(renameValue)) {
      setRenameError('Avoid these characters: \\ / : * ? " < > |');
      haptic('warning');
      return;
    }
    if (ws.renameFile(renameTarget.id, renameValue)) {
      haptic('success');
      setRenameTarget(null);
    }
  };

  // Android hardware back: close sheets → close editor → go home
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (scanOpen) return setScanOpen(false), true;
      if (createOpen) return setCreateOpen(false), true;
      if (moreFile) return setMoreFile(null), true;
      if (confirmReset) return setConfirmReset(false), true;
      if (renameTarget) return setRenameTarget(null), true;
      if (editorOpen) return setEditorOpen(false), true;
      if (activeTab !== 'home') return goTab('home'), true;
      return false;
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanOpen, createOpen, moreFile, confirmReset, renameTarget, editorOpen, activeTab]);

  const closeSheetsThen = (fn: () => void) => {
    setCreateOpen(false);
    setMoreFile(null);
    // Let the sheet start closing before heavy work / pickers open
    setTimeout(fn, 180);
  };

  /* ---------------- Content ---------------- */
  const renderContent = () => {
    if (editorOpen) {
      return (
        <UniversalViewerStage
          file={ws.activeFile}
          theme={theme}
          onBack={() => {
            setEditorOpen(false);
          }}
          onConvertFormat={ws.convert}
          onUpdateFile={ws.updateFile}
          onEnrichFile={ws.enrichFile}
          onSplitPdfPage={ws.splitPage}
          onShowToast={(m) => notify(m)}
        />
      );
    }
    switch (activeTab) {
      case 'files':
        return (
          <FilesScreen
            files={ws.files}
            layoutMode={prefs.filesLayout}
            onChangeLayout={(m) => updatePrefs({ filesLayout: m })}
            sort={prefs.filesSort}
            onChangeSort={(v) => updatePrefs({ filesSort: v })}
            onOpenFile={ws.open}
            onMore={setMoreFile}
            onToggleStar={ws.toggleStar}
            onPickFile={ws.pickFile}
            initialFilter={filesIntent?.filter}
            focusSearch={filesIntent?.focusSearch}
          />
        );
      case 'tools':
        return (
          <ToolsScreen
            files={ws.files}
            initialSourceId={ws.activeFile.id}
            onConvert={ws.convert}
            onConvertAndExport={ws.convertAndExport}
            onMerge={ws.mergeToPdf}
            onScan={() => setScanOpen(true)}
            onPickFile={ws.pickFile}
            onImportDesign={ws.importDesignUrl}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            files={ws.files}
            themePreference={prefs.themePreference}
            onChangeTheme={(p) => updatePrefs({ themePreference: p })}
            showIntro={prefs.showIntro}
            onToggleIntro={(v) => updatePrefs({ showIntro: v })}
            haptics={prefs.haptics}
            onToggleHaptics={(v) => {
              updatePrefs({ haptics: v });
              if (v) haptic('select');
            }}
            onReplayIntro={() => setShowSplash(true)}
            onResetWorkspace={() => setConfirmReset(true)}
          />
        );
      default:
        return (
          <HomeScreen
            files={ws.files}
            isDark={isDark}
            onOpenFile={ws.open}
            onMore={setMoreFile}
            onToggleStar={ws.toggleStar}
            onPickFile={ws.pickFile}
            onScan={() => setScanOpen(true)}
            onNew={openCreate}
            onOpenTools={() => goTab('tools')}
            onTemplate={ws.fromTemplate}
            onSeeAllFiles={() => goTab('files')}
            onSearch={() => openFiles({ focusSearch: true })}
            onSeeStarred={() => openFiles({ filter: 'starred' })}
            onToggleTheme={() => {
              // Landing back on the system's own look returns to following the system
              const next = isDark ? 'light' : 'dark';
              const systemLook = systemScheme === 'light' ? 'light' : 'dark';
              updatePrefs({ themePreference: next === systemLook ? 'system' : next });
            }}
          />
        );
    }
  };

  const showBottomBar = navMode === 'bottom' && !editorOpen;
  const bottomBarSpace = TAB_BAR_HEIGHT + Math.max(insets.bottom, 10);
  const pageIndicator = editorOpen && docScroll.indicator && docScroll.indicator.total > 1 ? docScroll.indicator : null;
  const contentBottomPad = showBottomBar
    ? bottomBarSpace + SPACE.xxl
    : insets.bottom + SPACE.xxxl + (editorOpen ? 56 : 0);
  const toastOffset = showBottomBar
    ? bottomBarSpace + SPACE.md
    : insets.bottom + SPACE.xl + (pageIndicator ? 52 : 0);

  const moreTargets = moreFile
    ? CONVERTIBLE_TARGETS.filter((t) => t.format !== moreFile.category)
    : [];

  return (
    <ThemeProvider theme={theme}>
      <StatusBar style={showSplash || isDark ? 'light' : 'dark'} />
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: theme.bg }}>
        {fontsLoaded && navMode !== 'bottom' ? (
          <SideNav
            activeTab={activeTab}
            editorOpen={editorOpen}
            onSelectTab={goTab}
            onCreate={openCreate}
            recentFiles={ws.files}
            onOpenFile={ws.open}
            activeFileId={ws.activeFile.id}
          />
        ) : null}

        {fontsLoaded ? (
        <DocScrollProvider api={docScroll.api}>
        <ScrollView
          ref={docScroll.scrollRef}
          onScroll={docScroll.onScroll}
          scrollEventThrottle={32}
          onLayout={docScroll.onViewportLayout}
          key={editorOpen ? `editor-${ws.activeFile.id}` : activeTab}
          // minWidth 0 stops wide horizontal carousels from stretching the page
          style={{ flex: 1, minWidth: 0 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={!isPhone}
          contentContainerStyle={{
            paddingTop: insets.top + (isPhone ? SPACE.md : SPACE.xxxl),
            paddingBottom: contentBottomPad,
            paddingHorizontal: gutter,
          }}
        >
          <View ref={docScroll.contentRef} collapsable={false} onLayout={docScroll.onWrapperLayout}>
            <FadeIn style={{ width: '100%', maxWidth: editorOpen ? 1280 : contentMaxWidth, alignSelf: 'center' }}>
              {renderContent()}
            </FadeIn>
          </View>
        </ScrollView>
        </DocScrollProvider>
        ) : null}

        {pageIndicator ? (
          <View
            pointerEvents="box-none"
            style={{
              position: 'absolute',
              left: layout.navWidth,
              right: 0,
              bottom: insets.bottom + SPACE.lg,
              alignItems: 'center',
            }}
          >
            <PageIndicatorPill
              current={pageIndicator.current}
              total={pageIndicator.total}
              unit={pageIndicator.unit}
              onJump={pageIndicator.onJump}
            />
          </View>
        ) : null}

        {fontsLoaded && showBottomBar ? (
          <BottomTabBar
            activeTab={activeTab}
            createOpen={createOpen}
            onSelectTab={goTab}
            onCreate={openCreate}
          />
        ) : null}

        <Toast toast={toast} bottomOffset={toastOffset} />
      </View>

      {/* ---------- Create / open sheet ---------- */}
      <BottomSheet
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New"
        subtitle="Scan paper, open a file, or start blank"
      >
        <View style={{ flexDirection: 'row', gap: SPACE.sm, paddingHorizontal: SPACE.sm, marginBottom: SPACE.md }}>
          <Button
            label="Scan"
            icon="camera"
            flex
            onPress={() => closeSheetsThen(() => setScanOpen(true))}
          />
          <Button
            label="Open file"
            icon="folder-plus"
            variant="secondary"
            flex
            onPress={() => closeSheetsThen(ws.pickFile)}
          />
        </View>
        <Overline style={{ paddingHorizontal: SPACE.md, marginTop: SPACE.sm, marginBottom: SPACE.xs }}>
          New
        </Overline>
        {CREATE_OPTIONS.map((o) => (
          <SheetAction
            key={o.format}
            icon="file"
            label={o.label}
            description={o.desc}
            leading={<FormatEmblem category={o.format} size="sm" />}
            onPress={() => closeSheetsThen(() => ws.createNew(o.format))}
          />
        ))}
      </BottomSheet>

      {/* ---------- File actions sheet ---------- */}
      <BottomSheet
        visible={!!moreFile}
        onClose={() => setMoreFile(null)}
        title={moreFile?.name}
        subtitle={moreFile ? `${fileMeta(moreFile)} · ${whenLabel(moreFile)}` : undefined}
      >
        {moreFile ? (
          <>
            <SheetAction
              icon="external-link"
              label="Open"
              onPress={() => {
                const f = moreFile;
                setMoreFile(null);
                ws.open(f);
              }}
            />
            <SheetAction
              icon="star"
              label={moreFile.starred ? 'Remove from starred' : 'Add to starred'}
              tint="#F5B400"
              tintBg="rgba(245,180,0,0.14)"
              onPress={() => {
                ws.toggleStar(moreFile.id);
                setMoreFile(null);
              }}
            />
            <SheetAction icon="edit-2" label="Rename" onPress={() => startRename(moreFile)} />
            <SheetAction
              icon="copy"
              label="Duplicate"
              description="Make a copy next to the original"
              onPress={() => {
                ws.duplicateFile(moreFile.id);
                setMoreFile(null);
              }}
            />
            <SheetAction
              icon="share"
              label="Export & share"
              description="Save or send through another app"
              onPress={() => {
                const f = moreFile;
                const target = (
                  ['pdf', 'word', 'pptx', 'excel'].includes(f.category) ? f.category : 'pdf'
                ) as ConvertibleTargetFormat;
                closeSheetsThen(() => ws.convertAndExport(f, target));
              }}
            />

            <Overline style={{ paddingHorizontal: SPACE.md, marginTop: SPACE.md, marginBottom: SPACE.xs }}>
              Convert to
            </Overline>
            {moreTargets.map((t) => (
              <SheetAction
                key={t.format}
                icon="refresh-cw"
                label={t.label}
                description={`Creates a new .${t.ext.toLowerCase()} copy`}
                tint={formatInk(t.format, theme)}
                tintBg={NATIVE_FORMAT_PALETTE[t.format].tintBg}
                onPress={() => {
                  const f = moreFile;
                  setMoreFile(null);
                  ws.convert(f, t.format);
                }}
              />
            ))}

            <View style={{ height: 1, backgroundColor: theme.border, marginVertical: SPACE.sm, marginHorizontal: SPACE.md }} />
            <SheetAction
              icon="trash-2"
              label="Delete"
              destructive
              onPress={() => {
                ws.deleteFile(moreFile.id);
                setMoreFile(null);
              }}
            />
          </>
        ) : null}
      </BottomSheet>

      {/* ---------- Rename ---------- */}
      <BottomSheet
        visible={!!renameTarget}
        onClose={() => setRenameTarget(null)}
        title="Rename file"
        subtitle={renameTarget?.name}
      >
        <View style={{ paddingHorizontal: SPACE.sm, gap: SPACE.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.sm }}>
            <TextField
              value={renameValue}
              onChangeText={(v) => {
                setRenameValue(v);
                if (renameError) setRenameError('');
              }}
              placeholder="File name"
              icon="file-text"
              style={{ flex: 1 }}
            />
            {renameTarget && splitName(renameTarget.name)[1] && !splitName(renameValue.trim())[1] ? (
              <Text style={[TYPE.callout, { color: theme.muted }]}>{splitName(renameTarget.name)[1]}</Text>
            ) : null}
          </View>
          {renameError ? (
            <Text style={[TYPE.caption, { color: theme.danger }]}>{renameError}</Text>
          ) : (
            <Text style={[TYPE.caption, { color: theme.muted }]}>
              The file type stays the same unless you type a new extension.
            </Text>
          )}
          <View style={{ flexDirection: 'row', gap: SPACE.sm, marginTop: SPACE.xs }}>
            <Button label="Cancel" variant="secondary" flex onPress={() => setRenameTarget(null)} />
            <Button label="Save" icon="check" flex disabled={!renameValue.trim()} onPress={submitRename} />
          </View>
        </View>
      </BottomSheet>

      {/* ---------- Confirm reset ---------- */}
      <BottomSheet
        visible={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Restore sample files?"
      >
        <View style={{ paddingHorizontal: SPACE.sm, gap: SPACE.lg }}>
          <Text style={[TYPE.body, { color: theme.subtext }]}>
            This replaces every file in your workspace with the original sample files. Files you created or
            opened will be removed from Folio.
          </Text>
          <View style={{ flexDirection: 'row', gap: SPACE.sm }}>
            <Button label="Cancel" variant="secondary" flex onPress={() => setConfirmReset(false)} />
            <Button
              label="Restore"
              icon="rotate-ccw"
              variant="danger"
              flex
              onPress={() => {
                setConfirmReset(false);
                ws.resetWorkspace();
              }}
            />
          </View>
        </View>
      </BottomSheet>

      <PhotoToPdfStudio
        visible={scanOpen}
        onClose={() => setScanOpen(false)}
        onCreatePdf={ws.createScannedPdf}
        onNotify={notify}
      />

      <PreloaderSplash visible={showSplash} onComplete={() => setShowSplash(false)} />
    </ThemeProvider>
  );
}
