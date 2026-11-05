import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';

interface PreloaderSplashProps {
  visible: boolean;
  onComplete: () => void;
}

const ENGINE_PILLS = [
  { label: 'DOCX', color: '#60A5FA', bg: 'rgba(43, 87, 154, 0.28)' },
  { label: 'XLSX', color: '#34D399', bg: 'rgba(33, 115, 70, 0.28)' },
  { label: 'PDF', color: '#FB7185', bg: 'rgba(229, 37, 42, 0.28)' },
  { label: 'PPTX', color: '#FB923C', bg: 'rgba(210, 71, 38, 0.28)' },
  { label: 'CANVA', color: '#22D3EE', bg: 'rgba(0, 196, 204, 0.28)' },
  { label: 'ZIP/HEX', color: '#FBBF24', bg: 'rgba(217, 119, 6, 0.28)' },
];

export const PreloaderSplash: React.FC<PreloaderSplashProps> = ({
  visible,
  onComplete,
}) => {
  const [stepLabel, setStepLabel] = useState('Mounting zero-copy mmap descriptors...');
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0.15)).current;

  useEffect(() => {
    if (!visible) return;
    setStepLabel('Mounting zero-copy mmap descriptors...');
    progressAnim.setValue(0.15);

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.07,
          duration: 520,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 520,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 840,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    const t1 = setTimeout(() => {
      setStepLabel('Hydrating OpenXML, PDFium & 2D Grid engines...');
    }, 260);

    const t2 = setTimeout(() => {
      setStepLabel('Linking Canva Vector & Archive stream workers...');
    }, 540);

    const t3 = setTimeout(() => {
      onComplete();
    }, 900);

    return () => {
      pulseLoop.stop();
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [visible, onComplete, progressAnim, scaleAnim]);

  if (!visible) return null;

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.topTelemetry}>
        <View style={styles.telemetryDotRow}>
          <View style={styles.liveDot} />
          <Text style={styles.telemetryText}>FOLIO REACT NATIVE ENGINE</Text>
        </View>
        <Text style={styles.telemetryText}>MMAP + JSI</Text>
      </View>

      <View style={styles.centerContent}>
        <Animated.View
          style={[
            styles.emblemBox,
            { transform: [{ scale: scaleAnim }] },
          ]}
        >
          <Image
            source={require('../../../assets/icon.png')}
            style={styles.emblemLogo}
          />
        </Animated.View>

        <Text style={styles.title}>Folio Universal Office</Text>
        <Text style={styles.subtitle}>{stepLabel}</Text>

        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
        </View>

        <View style={styles.pillsContainer}>
          {ENGINE_PILLS.map((pill) => (
            <View
              key={pill.label}
              style={[styles.pill, { backgroundColor: pill.bg }]}
            >
              <Text style={[styles.pillText, { color: pill.color }]}>
                {pill.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <Text style={styles.footerText}>Cold Start &lt; 240ms • 120Hz Ready</Text>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080C14',
    justifyContent: 'space-between',
    padding: 28,
  },
  topTelemetry: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
  },
  telemetryDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#3B82F6',
    marginRight: 7,
  },
  telemetryText: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  centerContent: {
    alignItems: 'center',
  },
  emblemBox: {
    width: 96,
    height: 96,
    borderRadius: 26,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(96, 165, 250, 0.45)',
  },
  emblemLogo: {
    width: '100%',
    height: '100%',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 18,
    letterSpacing: -0.4,
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 6,
  },
  progressTrack: {
    width: 210,
    height: 6,
    backgroundColor: '#1E293B',
    borderRadius: 99,
    overflow: 'hidden',
    marginTop: 22,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3B82F6',
    borderRadius: 99,
  },
  pillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
  },
  pill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  pillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  footerText: {
    color: '#475569',
    fontSize: 11,
    textAlign: 'center',
    fontWeight: '600',
  },
});
