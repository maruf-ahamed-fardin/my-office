import React from 'react';
import { Image, Text, View } from 'react-native';
import { CanvaDesignData } from '../../core/file-types';
import { PageStage } from './PageStage';

/* A design artboard drawn at its true pixel proportions. */

function parseDims(d: string): { w: number; h: number } {
  const m = d.match(/(\d+(?:\.\d+)?)\s*[×x*]\s*(\d+(?:\.\d+)?)/i);
  const w = m ? parseFloat(m[1]) : 1080;
  const h = m ? parseFloat(m[2]) : 1350;
  return { w: w > 0 ? w : 1080, h: h > 0 ? h : 1350 };
}

interface ArtboardViewProps {
  design: CanvaDesignData;
  hiddenLayers: Record<string, boolean>;
  tools?: React.ReactNode;
}

export const ArtboardView: React.FC<ArtboardViewProps> = ({ design, hiddenLayers, tools }) => {
  const { w, h } = parseDims(design.dimensions);
  const u = w / 1080; // design unit relative to a 1080px-wide board
  const colors = design.brandColors.length ? design.brandColors : ['#18181B', '#D9B26A', '#10B981'];
  const bg = colors[0];
  const accent = colors[1] || '#D9B26A';
  const cta = colors[2] || accent;

  const layer = (type: string, i = 0) => design.layers.filter((l) => l.type === type)[i];
  const visible = (id?: string) => !!id && !hiddenLayers[id];
  const headlineLayer = layer('text', 0);
  const subLayer = layer('text', 1);
  const vectorLayer = layer('vector');
  const shapeLayer = layer('shape');

  return (
    <PageStage
      pageWidth={w}
      pageHeight={h}
      pageCount={1}
      unit="Artboard"
      hideGrid
      paperColor={bg}
      caption={`${Math.round(w)} × ${Math.round(h)} px`}
      tools={tools}
      renderPage={() => (
        <View style={{ flex: 1, backgroundColor: bg, overflow: 'hidden' }}>
          {design.previewImageUrl ? (
            <Image source={{ uri: design.previewImageUrl }} resizeMode="cover" style={{ position: 'absolute', width: w, height: h }} />
          ) : null}

          {/* Vector mesh layer */}
          {visible(vectorLayer?.id) || !vectorLayer ? (
            <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
              {Array.from({ length: 12 }).map((_, i) => (
                <View
                  key={`v${i}`}
                  style={{ position: 'absolute', top: 0, bottom: 0, left: (w / 12) * i, width: 1.5 * u, backgroundColor: (vectorLayer?.colorHex || accent) + '22' }}
                />
              ))}
              {Array.from({ length: 14 }).map((_, i) => (
                <View
                  key={`h${i}`}
                  style={{ position: 'absolute', left: 0, right: 0, top: (h / 14) * i, height: 1.5 * u, backgroundColor: (vectorLayer?.colorHex || accent) + '22' }}
                />
              ))}
              <View
                style={{
                  position: 'absolute',
                  width: 760 * u,
                  height: 760 * u,
                  borderRadius: 380 * u,
                  right: -220 * u,
                  top: -180 * u,
                  backgroundColor: accent + '55',
                }}
              />
              <View
                style={{
                  position: 'absolute',
                  width: 420 * u,
                  height: 420 * u,
                  borderRadius: 210 * u,
                  left: -140 * u,
                  bottom: 120 * u,
                  backgroundColor: cta + '40',
                }}
              />
            </View>
          ) : null}

          <View style={{ position: 'absolute', left: 96 * u, right: 96 * u, bottom: 150 * u }}>
            {visible(headlineLayer?.id) ? (
              <Text style={{ fontSize: 96 * u, lineHeight: 104 * u, fontWeight: '900', letterSpacing: -2 * u, color: headlineLayer?.colorHex || '#FFFFFF' }}>
                {design.headline}
              </Text>
            ) : null}
            {visible(subLayer?.id) ? (
              <Text style={{ fontSize: 34 * u, lineHeight: 46 * u, color: subLayer?.colorHex || '#D4D4D8', marginTop: 28 * u }}>
                {design.subheadline}
              </Text>
            ) : null}
            {visible(shapeLayer?.id) ? (
              <View
                style={{
                  alignSelf: 'flex-start',
                  marginTop: 56 * u,
                  paddingHorizontal: 48 * u,
                  paddingVertical: 24 * u,
                  borderRadius: 999,
                  backgroundColor: shapeLayer?.colorHex || cta,
                }}
              >
                <Text style={{ fontSize: 30 * u, fontWeight: '800', color: '#FFFFFF' }}>{design.ctaText}</Text>
              </View>
            ) : null}
          </View>
        </View>
      )}
    />
  );
};
