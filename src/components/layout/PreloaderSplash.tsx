import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { DARK_SLATE_THEME } from '../../theme/theme';

interface PreloaderSplashProps {
  visible: boolean;
  onComplete: () => void;
}

const FORMAT_DOTS = ['#2B6CF6', '#12A26A', '#F26B1D', '#F0384F', '#0EA5C6'];

export const PreloaderSplash: React.FC<PreloaderSplashProps> = ({ visible, onComplete }) => {
  const enter = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const exit = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!visible) return;
    enter.setValue(0);
    progress.setValue(0);
    exit.setValue(1);

    Animated.spring(enter, {
      toValue: 1,
      damping: 16,
      stiffness: 140,
      mass: 0.9,
      useNativeDriver: true,
    }).start();

    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    glowLoop.start();

    Animated.timing(progress, {
      toValue: 1,
      duration: 1150,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const t = setTimeout(() => {
      Animated.timing(exit, {
        toValue: 0,
        duration: 220,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }).start(() => onComplete());
    }, 1350);

    return () => {
      glowLoop.stop();
      clearTimeout(t);
    };
  }, [visible, onComplete, enter, glow, progress, exit]);

  if (!visible) return null;

  const theme = DARK_SLATE_THEME;

  return (
    <Animated.View style={[styles.root, { opacity: exit }]}>
      <Pressable style={styles.center} onPress={onComplete} accessibilityLabel="Skip intro">
        {/* Ambient glow */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.glowWrap,
            {
              opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.8] }),
              transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.08] }) }],
            },
          ]}
        >
          {/* A tiny core with a huge blurred shadow = soft radial glow */}
          <View style={styles.glow} />
        </Animated.View>

        <Animated.View
          style={{
            alignItems: 'center',
            opacity: enter,
            transform: [
              { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
              { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
            ],
          }}
        >
          <View style={styles.logoShell}>
            <Image source={require('../../../assets/icon.png')} style={styles.logo} />
          </View>

          <Text style={styles.wordmark}>Folio</Text>
          <Text style={styles.tagline}>Documents, sheets, slides & PDFs — beautifully handled.</Text>

          <View style={styles.dotsRow}>
            {FORMAT_DOTS.map((c, i) => (
              <Animated.View
                key={c}
                style={[
                  styles.dot,
                  {
                    backgroundColor: c,
                    opacity: progress.interpolate({
                      inputRange: [i / FORMAT_DOTS.length, (i + 1) / FORMAT_DOTS.length],
                      outputRange: [0.25, 1],
                      extrapolate: 'clamp',
                    }),
                  },
                ]}
              />
            ))}
          </View>

          <View style={styles.track}>
            <Animated.View
              style={[
                styles.fill,
                {
                  transform: [
                    { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-160, 0] }) },
                  ],
                },
              ]}
            >
              <LinearGradient
                colors={theme.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </View>
        </Animated.View>

        <Text style={styles.footer}>Works offline · Your files stay on your device</Text>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#0C0C0B',
    zIndex: 1000,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  glowWrap: {
    position: 'absolute',
    width: 420,
    height: 420,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(217, 178, 106, 0.30)',
    boxShadow: '0px 0px 140px 110px rgba(217, 178, 106, 0.16)',
  },
  logoShell: {
    width: 96,
    height: 96,
    borderRadius: 30,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    boxShadow: '0px 18px 48px rgba(217, 178, 106, 0.30)',
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  wordmark: {
    marginTop: 26,
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: '800',
    letterSpacing: -1.4,
  },
  tagline: {
    marginTop: 8,
    color: 'rgba(235, 237, 245, 0.66)',
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
    maxWidth: 300,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 30,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  track: {
    marginTop: 18,
    width: 160,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  fill: {
    width: 160,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  footer: {
    position: 'absolute',
    bottom: 48,
    color: 'rgba(235, 237, 245, 0.38)',
    fontSize: 12.5,
    fontWeight: '600',
  },
});
