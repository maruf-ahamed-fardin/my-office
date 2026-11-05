import React, { useEffect, useRef } from 'react';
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
import { MONO_FONT } from '../../theme/theme';

interface PreloaderSplashProps {
  visible: boolean;
  onComplete: () => void;
}

export const PreloaderSplash: React.FC<PreloaderSplashProps> = ({
  visible,
  onComplete,
}) => {
  const progressAnim = useRef(new Animated.Value(0.1)).current;

  useEffect(() => {
    if (!visible) return;
    progressAnim.setValue(0.1);

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 480,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    const timer = setTimeout(() => {
      onComplete();
    }, 520);

    return () => {
      clearTimeout(timer);
    };
  }, [visible, onComplete, progressAnim]);

  if (!visible) return null;

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#09090B" />

      <View style={styles.topRow}>
        <Text style={styles.monoMeta}>FOLIO // DOCUMENT ENGINE</Text>
        <Text style={styles.monoMeta}>v2.4.0</Text>
      </View>

      <View style={styles.centerContent}>
        <View style={styles.emblemBox}>
          <Image
            source={require('../../../assets/icon.png')}
            style={styles.emblemLogo}
          />
        </View>

        <Text style={styles.title}>Folio</Text>
        <Text style={styles.subtitle}>
          Local-first Document Inspector &amp; Format Compiler
        </Text>

        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
        </View>
      </View>

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>DOCX • XLSX • PDF • PPTX • SVG • ZIP</Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090B',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  monoMeta: {
    fontFamily: MONO_FONT,
    color: '#52525B',
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  centerContent: {
    alignItems: 'center',
  },
  emblemBox: {
    width: 64,
    height: 64,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#27272A',
    backgroundColor: '#121215',
  },
  emblemLogo: {
    width: '100%',
    height: '100%',
  },
  title: {
    color: '#FAFAFA',
    fontSize: 20,
    fontWeight: '700',
    marginTop: 14,
    letterSpacing: -0.4,
  },
  subtitle: {
    color: '#71717A',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  progressTrack: {
    width: 160,
    height: 3,
    backgroundColor: '#18181B',
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 18,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FAFAFA',
    borderRadius: 2,
  },
  footerRow: {
    alignItems: 'center',
    paddingBottom: 6,
  },
  footerText: {
    fontFamily: MONO_FONT,
    color: '#52525B',
    fontSize: 10,
    letterSpacing: 0.6,
  },
});
