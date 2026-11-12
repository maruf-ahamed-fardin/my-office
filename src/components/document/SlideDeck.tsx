import React from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PptxSlideData } from '../../core/file-types';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS } from '../../theme/theme';
import { PAPER, PageStage } from './PageStage';

/* PowerPoint-style deck: every slide is a real 16:9 canvas (960×540). */

const W = PAPER.SLIDE.width;
const H = PAPER.SLIDE.height;
const ORANGE = '#F26B1D';
const NAVY = '#14182B';

const SlideNumber: React.FC<{ n: number; light?: boolean }> = ({ n, light }) => (
  <Text
    style={{
      position: 'absolute',
      right: 40,
      bottom: 26,
      fontSize: 14,
      fontWeight: '600',
      color: light ? 'rgba(255,255,255,0.6)' : '#9AA1AE',
    }}
  >
    {n}
  </Text>
);

const Kicker: React.FC<{ text: string; light?: boolean }> = ({ text, light }) => (
  <Text
    numberOfLines={1}
    style={{
      fontSize: 13,
      fontWeight: '800',
      letterSpacing: 2,
      color: light ? 'rgba(255,255,255,0.75)' : ORANGE,
      marginBottom: 14,
    }}
  >
    {text.toUpperCase()}
  </Text>
);

const TitleSlide: React.FC<{ s: PptxSlideData }> = ({ s }) => (
  <LinearGradient
    colors={['#121722', '#22314A', '#F26B1D']}
    locations={[0, 0.62, 1.4]}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={{ width: W, height: H, padding: 64, justifyContent: 'center' }}
  >
    <View style={{ position: 'absolute', right: -120, top: -120, width: 420, height: 420, borderRadius: 210, backgroundColor: 'rgba(255,255,255,0.07)' }} />
    <Kicker text={s.kicker} light />
    <Text numberOfLines={3} style={{ fontSize: 50, lineHeight: 58, fontWeight: '800', color: '#FFFFFF', letterSpacing: -1.2, maxWidth: 760 }}>
      {s.title}
    </Text>
    {s.subtitle ? (
      <Text numberOfLines={2} style={{ fontSize: 21, lineHeight: 29, color: 'rgba(255,255,255,0.82)', marginTop: 16, maxWidth: 700 }}>
        {s.subtitle}
      </Text>
    ) : null}
    {s.metricBadge ? (
      <View style={{ position: 'absolute', left: 64, bottom: 48, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.16)' }}>
        <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>{s.metricBadge}</Text>
      </View>
    ) : null}
    <SlideNumber n={s.slideNumber} light />
  </LinearGradient>
);

const Header: React.FC<{ s: PptxSlideData }> = ({ s }) => (
  <View>
    <Kicker text={s.kicker} />
    <Text numberOfLines={2} style={{ fontSize: 34, lineHeight: 40, fontWeight: '800', color: NAVY, letterSpacing: -0.6 }}>
      {s.title}
    </Text>
    {s.subtitle ? (
      <Text numberOfLines={2} style={{ fontSize: 16, lineHeight: 22, color: '#5B6475', marginTop: 8 }}>
        {s.subtitle}
      </Text>
    ) : null}
  </View>
);

const MetricsSlide: React.FC<{ s: PptxSlideData }> = ({ s }) => (
  <View style={{ width: W, height: H, padding: 56, backgroundColor: '#FFFFFF' }}>
    <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 10, backgroundColor: ORANGE }} />
    <Header s={s} />
    <View style={{ flexDirection: 'row', gap: 18, marginTop: 34 }}>
      {s.bullets.slice(0, 4).map((b, i) => {
        const [head, ...rest] = b.split(/[:—–-]\s/);
        return (
          <View key={i} style={{ flex: 1, padding: 18, borderRadius: 14, backgroundColor: '#F5F6FA', borderTopWidth: 4, borderTopColor: [ORANGE, '#22314A', '#12A26A', '#2B6CF6'][i % 4] }}>
            <Text numberOfLines={4} style={{ fontSize: 16.5, lineHeight: 22, fontWeight: '800', color: NAVY }}>
              {head}
            </Text>
            {rest.length ? (
              <Text numberOfLines={4} style={{ fontSize: 13, lineHeight: 18, color: '#5B6475', marginTop: 8 }}>
                {rest.join(' — ')}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
    {s.metricBadge ? (
      <Text style={{ position: 'absolute', left: 56, bottom: 26, fontSize: 13, fontWeight: '700', color: ORANGE }}>{s.metricBadge}</Text>
    ) : null}
    <SlideNumber n={s.slideNumber} />
  </View>
);

const ArchitectureSlide: React.FC<{ s: PptxSlideData }> = ({ s }) => (
  <View style={{ width: W, height: H, padding: 56, backgroundColor: '#F7F8FC' }}>
    <Header s={s} />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 30 }}>
      {s.bullets.slice(0, 6).map((b, i) => (
        <View key={i} style={{ width: (W - 112 - 28) / 3, minHeight: 92, padding: 16, borderRadius: 12, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#DDE1EC' }}>
          <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: '#22314A', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>{i + 1}</Text>
          </View>
          <Text numberOfLines={3} style={{ fontSize: 13.5, lineHeight: 18, color: NAVY, fontWeight: '600' }}>
            {b}
          </Text>
        </View>
      ))}
    </View>
    <SlideNumber n={s.slideNumber} />
  </View>
);

const RoadmapSlide: React.FC<{ s: PptxSlideData }> = ({ s }) => {
  const items = s.bullets.slice(0, 5);
  return (
    <View style={{ width: W, height: H, padding: 56, backgroundColor: '#FFFFFF' }}>
      <Header s={s} />
      <View style={{ marginTop: 56 }}>
        <View style={{ position: 'absolute', left: 8, right: 8, top: 9, height: 3, backgroundColor: '#E3E6EE' }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {items.map((b, i) => (
            <View key={i} style={{ width: (W - 112) / items.length - 12 }}>
              <View style={{ width: 21, height: 21, borderRadius: 11, backgroundColor: i === 0 ? ORANGE : '#FFFFFF', borderWidth: 4, borderColor: ORANGE }} />
              <Text style={{ fontSize: 12, fontWeight: '800', color: ORANGE, marginTop: 14 }}>PHASE {i + 1}</Text>
              <Text numberOfLines={4} style={{ fontSize: 13.5, lineHeight: 19, color: NAVY, marginTop: 4 }}>
                {b}
              </Text>
            </View>
          ))}
        </View>
      </View>
      <SlideNumber n={s.slideNumber} />
    </View>
  );
};

const BulletSlide: React.FC<{ s: PptxSlideData }> = ({ s }) => (
  <View style={{ width: W, height: H, padding: 56, backgroundColor: '#FFFFFF' }}>
    <Header s={s} />
    <View style={{ marginTop: 26, gap: 14 }}>
      {s.bullets.slice(0, 6).map((b, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: ORANGE, marginTop: 9 }} />
          <Text numberOfLines={2} style={{ flex: 1, fontSize: 19, lineHeight: 27, color: '#2A3042' }}>
            {b}
          </Text>
        </View>
      ))}
    </View>
    <SlideNumber n={s.slideNumber} />
  </View>
);

export const SlideCanvas: React.FC<{ slide: PptxSlideData }> = ({ slide }) => {
  switch (slide.layout) {
    case 'title':
      return <TitleSlide s={slide} />;
    case 'metrics':
      return <MetricsSlide s={slide} />;
    case 'architecture':
      return <ArchitectureSlide s={slide} />;
    case 'roadmap':
      return <RoadmapSlide s={slide} />;
    default:
      return <BulletSlide s={slide} />;
  }
};

interface SlideDeckProps {
  slides: PptxSlideData[];
  showNotes: boolean;
  onActiveChange?: (i: number) => void;
  tools?: React.ReactNode;
}

export const SlideDeck: React.FC<SlideDeckProps> = ({ slides, showNotes, onActiveChange, tools }) => {
  const theme = useTheme();
  return (
    <PageStage
      pageWidth={W}
      pageHeight={H}
      pageCount={slides.length}
      unit="Slide"
      caption="16:9 Widescreen"
      onActiveChange={onActiveChange}
      tools={tools}
      renderPage={(i) => <SlideCanvas slide={slides[i]} />}
      renderBelowPage={
        showNotes
          ? (i) =>
              slides[i].speakerNotes ? (
                <View
                  style={{
                    borderRadius: RADIUS.md,
                    padding: 12,
                    backgroundColor: theme.isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.75)',
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '800', letterSpacing: 0.6, color: theme.muted, marginBottom: 4 }}>
                    SPEAKER NOTES
                  </Text>
                  <Text style={{ fontSize: 13.5, lineHeight: 19, color: theme.text }}>{slides[i].speakerNotes}</Text>
                </View>
              ) : null
          : undefined
      }
    />
  );
};
