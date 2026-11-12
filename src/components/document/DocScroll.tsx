import React, { createContext, useContext, useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollView, View } from 'react-native';

/**
 * Bridges the editor's outer ScrollView to the page canvas so it can
 * (a) know which page is on screen and (b) jump to a page.
 */

export interface PageIndicatorState {
  current: number; // 0-based
  total: number;
  unit: string; // "Page" | "Slide"
  onJump: (index: number) => void;
}

type ViewInstanceT = React.ComponentRef<typeof View>;

export interface DocScrollApi {
  subscribe: (fn: (y: number) => void) => () => void;
  getY: () => number;
  getViewportHeight: () => number;
  /** Scroll so that the given y (relative to the content wrapper) is at the top */
  scrollTo: (y: number) => void;
  contentRef: React.RefObject<ViewInstanceT | null>;
  setIndicator: (s: PageIndicatorState | null) => void;
}

type ViewInstance = React.ComponentRef<typeof View>;
type ScrollInstance = React.ComponentRef<typeof ScrollView>;

const Ctx = createContext<DocScrollApi | null>(null);

export const useDocScroll = () => useContext(Ctx);

export function useDocScrollController() {
  const scrollRef = useRef<ScrollInstance>(null);
  const contentRef = useRef<ViewInstance>(null);
  const y = useRef(0);
  const viewportH = useRef(0);
  const wrapperTop = useRef(0);
  const listeners = useRef(new Set<(y: number) => void>());
  const [indicator, setIndicator] = useState<PageIndicatorState | null>(null);

  const api = useMemo<DocScrollApi>(
    () => ({
      subscribe: (fn) => {
        listeners.current.add(fn);
        return () => {
          listeners.current.delete(fn);
        };
      },
      getY: () => Math.max(0, y.current - wrapperTop.current),
      getViewportHeight: () => viewportH.current,
      scrollTo: (target) =>
        scrollRef.current?.scrollTo({ y: Math.max(0, target + wrapperTop.current), animated: true }),
      contentRef,
      setIndicator,
    }),
    []
  );

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    y.current = e.nativeEvent.contentOffset.y;
    const rel = Math.max(0, y.current - wrapperTop.current);
    listeners.current.forEach((fn) => fn(rel));
  };
  const onViewportLayout = (e: LayoutChangeEvent) => {
    viewportH.current = e.nativeEvent.layout.height;
  };
  const onWrapperLayout = (e: LayoutChangeEvent) => {
    wrapperTop.current = e.nativeEvent.layout.y;
  };

  return { api, scrollRef, contentRef, onScroll, onViewportLayout, onWrapperLayout, indicator, setIndicator };
}

export const DocScrollProvider: React.FC<{ api: DocScrollApi; children: React.ReactNode }> = ({
  api,
  children,
}) => <Ctx.Provider value={api}>{children}</Ctx.Provider>;
