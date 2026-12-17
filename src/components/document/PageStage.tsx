import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, ScrollView, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { useLayout } from '../../theme/useLayout';
import { RADIUS, SPACE } from '../../theme/theme';
import { Touchable } from '../ui/primitives';
import { useDocScroll } from './DocScroll';

import { fontWeightStyle } from '../../theme/theme';
/* ==========================================================================
   PageStage — renders fixed-proportion document pages on a calibrated desk
   backdrop, with a single compact browser-style toolbar (caption, tools, zoom, grid).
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
  renderBelowPage?: (index: number) => React.ReactNode;
  onActiveChange?: (index: number) => void;
  caption?: string;
  tools?: React.ReactNode;
  hideGrid?: boolean;
}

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
        ? '0px 2px 6px rgba(15,23,42,0.14), 0px 10px 28px rgba(15,23,42,0.16)'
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

  const pad = isPhone ? 12 : 24;
  const gap = isPhone ? 14 : 22;
  const avail = Math.max(0, canvasW - pad * 2);
  const fitScale = avail > 0 ? Math.min(avail / pageWidth, 1.25) : 0;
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
      // ignore on platforms without measureLayout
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

  useEffect(() => {
    if (!doc) return;
    if (gridMode || pageCount < 1) {
      doc.setIndicator(null);
      return;
    }
    doc.setIndicator({ current: active, total: pageCount, unit, onJump: jumpTo });
  }, [doc, active, pageCount, unit, gridMode, jumpTo]);

  useEffect(() => () => doc?.setIndicator(null), [doc]);

  const canvasBg = theme.sunken;

  const CtrlBtn: React.FC<{
    icon: keyof typeof Feather.glyphMap;
    label: string;
    onPress: () => void;
    active?: boolean;
    disabled?: boolean;
  }> = ({ icon, label, onPress, active: on, disabled }) => (
    <Touchable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      style={{
        width: 32,
        height: 32,
        borderRadius: RADIUS.sm,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: on ? theme.accent : theme.cardAlt,
      }}
    >
      <Feather name={icon} size={15} color={on ? '#FFFFFF' : theme.text} />
    </Touchable>
  );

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
          <Text style={{ fontSize: 12, ...fontWeightStyle('700'), color: i === active ? theme.accentText : theme.subtext }}>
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
        borderRadius: isPhone ? 0 : RADIUS.lg,
        marginHorizontal: isPhone ? -gutter : 0,
        borderWidth: isPhone ? 0 : 1,
        borderColor: theme.border,
        overflow: 'hidden',
      }}
    >
      {/* Docked browser-style canvas toolbar */}
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: SPACE.sm,
          paddingHorizontal: pad,
          paddingVertical: 10,
          backgroundColor: theme.card,
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
          <Text numberOfLines={1} style={{ fontSize: 12.5, ...fontWeightStyle('600'), color: theme.text }}>
            {pageCount} {unit === 'Artboard' ? 'artboard' : `${unit.toLowerCase()}${pageCount === 1 ? '' : 's'}`}
          </Text>
          {caption ? (
            <Text numberOfLines={1} style={{ fontSize: 12, color: theme.muted }}>
              · {caption}
            </Text>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {tools}
          {!gridMode ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                borderRadius: RADIUS.sm,
                backgroundColor: theme.cardAlt,
                padding: 2,
              }}
            >
              <Touchable
                onPress={() => setZoomIdx((z) => Math.max(0, z - 1))}
                disabled={zoomIdx === 0}
                accessibilityLabel="Zoom out"
                style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}
              >
                <Feather name="minus" size={14} color={theme.text} />
              </Touchable>
              <Touchable
                onPress={() => setZoomIdx(0)}
                accessibilityLabel="Fit to width"
                scaleOnPress={false}
                style={{ minWidth: 40, height: 28, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text style={{ fontSize: 12, ...fontWeightStyle('700'), color: theme.text }}>
                  {zoomIdx === 0 ? 'Fit' : `${Math.round(ZOOMS[zoomIdx] * 100)}%`}
                </Text>
              </Touchable>
              <Touchable
                onPress={() => setZoomIdx((z) => Math.min(ZOOMS.length - 1, z + 1))}
                disabled={zoomIdx === ZOOMS.length - 1}
                accessibilityLabel="Zoom in"
                style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}
              >
                <Feather name="plus" size={14} color={theme.text} />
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
      </View>

      <View style={{ paddingVertical: pad }}>
        {canvasW === 0 ? (
          <View style={{ height: 320 }} />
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
    </View>
  );
};

/* --------------------------------------------------------------------------
   Floating "Page x / n" pill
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
        backgroundColor: 'rgba(15, 23, 42, 0.90)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        paddingHorizontal: 4,
        height: 38,
        boxShadow: '0px 6px 18px rgba(0,0,0,0.28)',
      }}
    >
      <Touchable
        onPress={() => onJump(current - 1)}
        disabled={current === 0}
        accessibilityLabel={`Previous ${unit.toLowerCase()}`}
        style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}
      >
        <Feather name="chevron-up" size={17} color="#FFFFFF" />
      </Touchable>
      <Text style={{ color: '#FFFFFF', fontSize: 13, ...fontWeightStyle('700'), paddingHorizontal: 6, minWidth: 60, textAlign: 'center' }}>
        {current + 1} / {total}
      </Text>
      <Touchable
        onPress={() => onJump(current + 1)}
        disabled={current >= total - 1}
        accessibilityLabel={`Next ${unit.toLowerCase()}`}
        style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}
      >
        <Feather name="chevron-down" size={17} color="#FFFFFF" />
      </Touchable>
    </View>
  );
};

export const StageToggle: React.FC<{
  icon: keyof typeof Feather.glyphMap;
  label: string;
  active?: boolean;
  onPress: () => void;
}> = ({ icon, label, active, onPress }) => {
  const theme = useTheme();
  const { isPhone } = useLayout();
  const fg = active ? '#FFFFFF' : theme.text;
  return (
    <Touchable
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={{
        height: 32,
        paddingHorizontal: isPhone ? 9 : 11,
        borderRadius: RADIUS.sm,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: active ? theme.accent : theme.cardAlt,
      }}
    >
      <Feather name={icon} size={14} color={fg} />
      {!isPhone ? <Text style={{ fontSize: 12, ...fontWeightStyle('600'), color: fg }}>{label}</Text> : null}
    </Touchable>
  );
};
