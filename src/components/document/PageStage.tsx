import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, ScrollView, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { useLayout } from '../../theme/useLayout';
import { RADIUS } from '../../theme/theme';
import { Touchable } from '../ui/primitives';
import { useDocScroll } from './DocScroll';

/* ==========================================================================
   PageStage — renders fixed-size "paper" pages on a neutral canvas, the way a
   desktop office app or CamScanner shows a document: real page proportions,
   drop shadows, page numbers, zoom, and a page-grid overview.
   Pages are drawn at a logical size (e.g. A4 = 595×842) and scaled to fit.
   ========================================================================== */

export const PAPER = {
  A4: { width: 595, height: 842 },
  SLIDE: { width: 960, height: 540 },
} as const;

const ZOOMS = [1, 1.25, 1.5, 2] as const;

interface PageStageProps {
  pageWidth: number;
  pageHeight: number;
  pageCount: number;
  renderPage: (index: number) => React.ReactNode;
  unit?: 'Page' | 'Slide' | 'Artboard';
  paperColor?: string;
  /** Unscaled content shown under each page (e.g. speaker notes) */
  renderBelowPage?: (index: number) => React.ReactNode;
  onActiveChange?: (index: number) => void;
  /** Small caption shown in the canvas toolbar, e.g. "A4 · Portrait" */
  caption?: string;
  /** Extra controls placed in the canvas toolbar */
  tools?: React.ReactNode;
  /** Hide the page-grid button (single artboards) */
  hideGrid?: boolean;
}

/** One page scaled from logical size into its on-screen box */
const ScaledPage: React.FC<{
  w: number;
  h: number;
  scale: number;
  paper: string;
  children: React.ReactNode;
  elevated?: boolean;
}> = ({ w, h, scale, paper, children, elevated = true }) => (
  <View
    style={{
      width: w * scale,
      height: h * scale,
      backgroundColor: paper,
      borderRadius: 2,
      overflow: 'hidden',
      boxShadow: elevated
        ? '0px 1px 2px rgba(0,0,0,0.18), 0px 6px 18px rgba(0,0,0,0.16)'
        : undefined,
    }}
  >
    <View
      pointerEvents="box-none"
      style={{
        width: w,
        height: h,
        transform: [{ scale }],
        transformOrigin: 'top left',
      }}
    >
      {children}
    </View>
  </View>
);

export const PageStage: React.FC<PageStageProps> = ({
  pageWidth,
  pageHeight,
  pageCount,
  renderPage,
  unit = 'Page',
  paperColor = '#FFFFFF',
  renderBelowPage,
  onActiveChange,
  caption,
  tools,
  hideGrid,
}) => {
  const theme = useTheme();
  const { isPhone, gutter } = useLayout();
  const doc = useDocScroll();

  const [canvasW, setCanvasW] = useState(0);
  const [zoomIdx, setZoomIdx] = useState(0);
  const [gridMode, setGridMode] = useState(false);
  const [active, setActive] = useState(0);

  const columnRef = useRef<React.ComponentRef<typeof View>>(null);
  const columnTop = useRef(0);
  const pageTops = useRef<number[]>([]);
  const lastMeasure = useRef(0);

  const pad = isPhone ? 14 : 28;
  const gap = isPhone ? 16 : 24;
  const avail = Math.max(0, canvasW - pad * 2);
  // Don't blow small pages up beyond ~1.15x on large screens
  const fitScale = avail > 0 ? Math.min(avail / pageWidth, 1.15) : 0;
  const scale = fitScale * ZOOMS[zoomIdx];
  const zoomed = ZOOMS[zoomIdx] > 1;

  const onCanvasLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w !== canvasW) setCanvasW(w);
  };

  const measureColumn = useCallback(() => {
    const col = columnRef.current;
    const content = doc?.contentRef.current;
    if (!col || !content) return;
    try {
      col.measureLayout(
        content,
        (_x: number, y: number) => {
          columnTop.current = y;
        },
        () => {}
      );
    } catch {
      // measureLayout unsupported — indicator falls back to page 1
    }
  }, [doc]);

  const computeActive = useCallback(
    (scrollY: number) => {
      if (!pageTops.current.length) return;
      const now = Date.now();
      if (now - lastMeasure.current > 600) {
        lastMeasure.current = now;
        measureColumn();
      }
      const probe = scrollY + (doc?.getViewportHeight() || 600) * 0.35 - columnTop.current;
      let idx = 0;
      for (let i = 0; i < pageTops.current.length; i++) {
        if (pageTops.current[i] <= probe) idx = i;
      }
      setActive((prev) => (prev === idx ? prev : idx));
    },
    [doc, measureColumn]
  );

  useEffect(() => {
    if (!doc) return;
    return doc.subscribe(computeActive);
  }, [doc, computeActive]);

  useEffect(() => {
    onActiveChange?.(active);
  }, [active, onActiveChange]);

  const jumpTo = useCallback(
    (i: number) => {
      const target = Math.max(0, Math.min(pageCount - 1, i));
      setGridMode(false);
      setActive(target);
      // wait a frame so list mode is laid out before scrolling
      setTimeout(() => {
        measureColumn();
        setTimeout(() => {
          const top = pageTops.current[target];
          if (doc && top !== undefined) doc.scrollTo(columnTop.current + top - 12);
        }, 60);
      }, 30);
    },
    [doc, measureColumn, pageCount]
  );

  // Publish the floating "Page x / n" indicator
  useEffect(() => {
    if (!doc) return;
    if (gridMode || pageCount < 1) {
      doc.setIndicator(null);
      return;
    }
    doc.setIndicator({ current: active, total: pageCount, unit, onJump: jumpTo });
  }, [doc, active, pageCount, unit, gridMode, jumpTo]);

  useEffect(() => () => doc?.setIndicator(null), [doc]);

  const canvasBg = theme.isDark ? '#1A1D25' : '#E4E6EC';
  const ctrlBg = theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.85)';
  const ctrlFg = theme.isDark ? '#E6E8EF' : '#2A3042';

  const CtrlBtn: React.FC<{ icon: keyof typeof Feather.glyphMap; label: string; onPress: () => void; active?: boolean; disabled?: boolean }> = ({
    icon,
    label,
    onPress,
    active: on,
    disabled,
  }) => (
    <Touchable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      style={{
        width: 36,
        height: 36,
        borderRadius: RADIUS.sm + 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: on ? theme.accent : ctrlBg,
      }}
    >
      <Feather name={icon} size={16} color={on ? '#FFFFFF' : ctrlFg} />
    </Touchable>
  );

  /* ---------------- Page list ---------------- */
  const pageList = (
    <View ref={columnRef} collapsable={false} style={{ alignItems: zoomed ? 'flex-start' : 'center', gap }}>
      {Array.from({ length: pageCount }).map((_, i) => (
        <View
          key={i}
          onLayout={(e) => {
            pageTops.current[i] = e.nativeEvent.layout.y;
            if (i === 0) measureColumn();
          }}
          style={{ alignItems: 'center', gap: 8 }}
        >
          <ScaledPage w={pageWidth} h={pageHeight} scale={scale} paper={paperColor}>
            {renderPage(i)}
          </ScaledPage>
          {renderBelowPage ? (
            <View style={{ width: pageWidth * Math.min(scale, fitScale) }}>{renderBelowPage(i)}</View>
          ) : null}
        </View>
      ))}
    </View>
  );

  /* ---------------- Page grid (overview) ---------------- */
  const gridCols = isPhone ? 2 : avail > 900 ? 4 : 3;
  const gridGap = 14;
  const thumbW = avail > 0 ? (avail - gridGap * (gridCols - 1)) / gridCols : 0;
  const thumbScale = thumbW / pageWidth;
  const pageGrid = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: gridGap }}>
      {Array.from({ length: pageCount }).map((_, i) => (
        <Touchable
          key={i}
          onPress={() => jumpTo(i)}
          accessibilityLabel={`${unit} ${i + 1}`}
          style={{ width: thumbW, alignItems: 'center', gap: 6 }}
        >
          <View
            style={{
              borderRadius: 4,
              borderWidth: 2,
              borderColor: i === active ? theme.accent : 'transparent',
            }}
          >
            <View pointerEvents="none">
              <ScaledPage w={pageWidth} h={pageHeight} scale={thumbScale - 4 / pageWidth} paper={paperColor}>
                {renderPage(i)}
              </ScaledPage>
            </View>
          </View>
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: i === active ? theme.accentText : theme.subtext }}>
            {i + 1}
          </Text>
        </Touchable>
      ))}
    </View>
  );

  return (
    <View
      onLayout={onCanvasLayout}
      style={{
        backgroundColor: canvasBg,
        borderRadius: isPhone ? 0 : RADIUS.xl,
        marginHorizontal: isPhone ? -gutter : 0,
        paddingVertical: pad,
        overflow: 'hidden',
      }}
    >
      {/* Canvas toolbar */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingHorizontal: pad,
          marginBottom: pad,
        }}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '700', color: ctrlFg }}>
            {pageCount} {unit === 'Artboard' ? 'artboard' : `${unit.toLowerCase()}${pageCount === 1 ? '' : 's'}`}
          </Text>
          {caption ? (
            <Text numberOfLines={1} style={{ fontSize: 12, color: theme.muted, marginTop: 1 }}>
              {caption}
            </Text>
          ) : null}
        </View>
        {tools}
        {!gridMode ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              borderRadius: RADIUS.sm + 2,
              backgroundColor: ctrlBg,
            }}
          >
            <Touchable
              onPress={() => setZoomIdx((z) => Math.max(0, z - 1))}
              disabled={zoomIdx === 0}
              accessibilityLabel="Zoom out"
              style={{ width: 34, height: 36, alignItems: 'center', justifyContent: 'center' }}
            >
              <Feather name="minus" size={16} color={ctrlFg} />
            </Touchable>
            <Touchable
              onPress={() => setZoomIdx(0)}
              accessibilityLabel="Fit to width"
              scaleOnPress={false}
              style={{ minWidth: 44, height: 36, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: ctrlFg }}>
                {zoomIdx === 0 ? 'Fit' : `${Math.round(ZOOMS[zoomIdx] * 100)}%`}
              </Text>
            </Touchable>
            <Touchable
              onPress={() => setZoomIdx((z) => Math.min(ZOOMS.length - 1, z + 1))}
              disabled={zoomIdx === ZOOMS.length - 1}
              accessibilityLabel="Zoom in"
              style={{ width: 34, height: 36, alignItems: 'center', justifyContent: 'center' }}
            >
              <Feather name="plus" size={16} color={ctrlFg} />
            </Touchable>
          </View>
        ) : null}
        {!hideGrid && pageCount > 1 ? (
          <CtrlBtn
            icon="grid"
            label={gridMode ? 'Show pages' : 'Show all pages'}
            active={gridMode}
            onPress={() => setGridMode((g) => !g)}
          />
        ) : null}
      </View>

      {canvasW === 0 ? (
        <View style={{ height: 300 }} />
      ) : gridMode ? (
        <View style={{ paddingHorizontal: pad }}>{pageGrid}</View>
      ) : zoomed ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator
          contentContainerStyle={{ paddingHorizontal: pad }}
        >
          {pageList}
        </ScrollView>
      ) : (
        <View style={{ paddingHorizontal: pad }}>{pageList}</View>
      )}
    </View>
  );
};

/* --------------------------------------------------------------------------
   Floating "Page x / n" pill — rendered by the app shell above the content
   -------------------------------------------------------------------------- */

export const PageIndicatorPill: React.FC<{
  current: number;
  total: number;
  unit: string;
  onJump: (i: number) => void;
}> = ({ current, total, unit, onJump }) => {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: RADIUS.pill,
        backgroundColor: 'rgba(18, 20, 28, 0.88)',
        paddingHorizontal: 4,
        height: 40,
        boxShadow: '0px 6px 18px rgba(0,0,0,0.28)',
      }}
    >
      <Touchable
        onPress={() => onJump(current - 1)}
        disabled={current === 0}
        accessibilityLabel={`Previous ${unit.toLowerCase()}`}
        style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}
      >
        <Feather name="chevron-up" size={18} color="#FFFFFF" />
      </Touchable>
      <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontWeight: '700', paddingHorizontal: 6, minWidth: 64, textAlign: 'center' }}>
        {current + 1} / {total}
      </Text>
      <Touchable
        onPress={() => onJump(current + 1)}
        disabled={current >= total - 1}
        accessibilityLabel={`Next ${unit.toLowerCase()}`}
        style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}
      >
        <Feather name="chevron-down" size={18} color="#FFFFFF" />
      </Touchable>
    </View>
  );
};


/** Compact pill toggle for the canvas toolbar */
export const StageToggle: React.FC<{
  icon: keyof typeof Feather.glyphMap;
  label: string;
  active?: boolean;
  onPress: () => void;
}> = ({ icon, label, active, onPress }) => {
  const theme = useTheme();
  const { isPhone } = useLayout();
  const idle = theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.85)';
  const fg = active ? '#FFFFFF' : theme.isDark ? '#E6E8EF' : '#2A3042';
  return (
    <Touchable
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={{
        height: 36,
        paddingHorizontal: isPhone ? 10 : 12,
        borderRadius: RADIUS.sm + 2,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: active ? theme.accent : idle,
      }}
    >
      <Feather name={icon} size={15} color={fg} />
      {!isPhone ? <Text style={{ fontSize: 12.5, fontWeight: '700', color: fg }}>{label}</Text> : null}
    </Touchable>
  );
};
