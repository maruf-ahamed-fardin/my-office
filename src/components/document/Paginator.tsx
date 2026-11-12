import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, LayoutChangeEvent, View } from 'react-native';

/* ==========================================================================
   Paginator — flows a list of content blocks into fixed-height pages.
   Every block is rendered once off-screen at the real content width to
   measure it, then blocks are packed greedily into pages (like Word does).
   ========================================================================== */

export interface FlowBlock {
  key: string;
  node: React.ReactNode;
  /** Don't leave this block alone at the bottom of a page (headings) */
  keepWithNext?: boolean;
  /** Always start a new page before this block */
  breakBefore?: boolean;
}

interface PaginatorProps {
  blocks: FlowBlock[];
  contentWidth: number;
  /** Usable height of a page's content box */
  contentHeight: number;
  /** Changes whenever block content changes, forcing a re-measure */
  layoutKey: string;
  children: (pages: FlowBlock[][]) => React.ReactNode;
}

export function paginate(blocks: FlowBlock[], heights: Record<string, number>, cap: number) {
  const pages: FlowBlock[][] = [[]];
  let used = 0;
  blocks.forEach((b, i) => {
    const h = heights[b.key] || 0;
    const cur = pages[pages.length - 1];
    const next = blocks[i + 1];
    const reserve = b.keepWithNext && next ? Math.min(heights[next.key] || 0, cap * 0.25) : 0;
    const needBreak = cur.length > 0 && (b.breakBefore || used + h + reserve > cap);
    if (needBreak) {
      pages.push([b]);
      used = h;
    } else {
      cur.push(b);
      used += h;
    }
  });
  return pages;
}

/** Splits long text into sentence groups so paragraphs can break across pages */
export function splitText(text: string, maxChars = 420): string[] {
  if (text.length <= maxChars) return [text];
  const sentences = text.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) || [text];
  const out: string[] = [];
  let buf = '';
  sentences.forEach((s) => {
    if ((buf + s).length > maxChars && buf) {
      out.push(buf.trim());
      buf = s;
    } else {
      buf += s;
    }
  });
  if (buf.trim()) out.push(buf.trim());
  return out;
}

export const Paginator: React.FC<PaginatorProps> = ({
  blocks,
  contentWidth,
  contentHeight,
  layoutKey,
  children,
}) => {
  const [measured, setMeasured] = useState<{ key: string; heights: Record<string, number> }>({
    key: '',
    heights: {},
  });

  // Reset measurements when content changes
  useEffect(() => {
    setMeasured({ key: layoutKey, heights: {} });
  }, [layoutKey]);

  const heights = measured.key === layoutKey ? measured.heights : {};
  const ready = blocks.every((b) => heights[b.key] !== undefined);

  const pages = useMemo(
    () => (ready ? paginate(blocks, heights, contentHeight) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, layoutKey, contentHeight]
  );

  const onBlockLayout = (key: string) => (e: LayoutChangeEvent) => {
    const h = Math.ceil(e.nativeEvent.layout.height);
    setMeasured((prev) => {
      if (prev.key !== layoutKey) return prev;
      if (prev.heights[key] === h) return prev;
      return { key: prev.key, heights: { ...prev.heights, [key]: h } };
    });
  };

  return (
    <>
      {/* Off-screen measuring pass */}
      {!ready ? (
        <View style={{ height: 0, overflow: 'hidden' }} pointerEvents="none">
          <View style={{ width: contentWidth, opacity: 0 }}>
            {blocks.map((b) => (
              <View key={b.key} onLayout={onBlockLayout(b.key)}>
                {b.node}
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {pages ? (
        children(pages)
      ) : (
        <View style={{ height: 240, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator />
        </View>
      )}
    </>
  );
};

/* --------------------------------------------------------------------------
   FitBox — shrinks its content to fit a fixed box (for fixed-layout pages)
   -------------------------------------------------------------------------- */

export const FitBox: React.FC<{ width: number; height: number; children: React.ReactNode }> = ({
  width,
  height,
  children,
}) => {
  const [natural, setNatural] = useState(0);
  const s = natural > height ? height / natural : 1;
  return (
    <View style={{ width, height, overflow: 'hidden', alignItems: 'center' }}>
      <View
        onLayout={(e) => setNatural(Math.ceil(e.nativeEvent.layout.height))}
        style={{ width, transform: [{ scale: s }], transformOrigin: 'top center' }}
      >
        {children}
      </View>
    </View>
  );
};
