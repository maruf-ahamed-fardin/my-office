import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';

interface PreloaderSplashProps {
  visible: boolean;
  onComplete: () => void;
}

/**
 * Clean, quiet architectural launch screen.
 * No glowing neon blobs or bouncy AI-slop visuals — crisp mark, thin rule, instant dismiss.
 */
export const PreloaderSplash: React.FC<PreloaderSplashProps> = ({ visible, onComplete }) => {
  const enter = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const exit = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!visible) return;
    enter.setValue(0);
    progress.setValue(0);
    exit.setValue(1);

    Animated.timing(enter, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    Animated.timing(progress, {
      toValue: 1,
      duration: 620,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const t = setTimeout(() => {
      Animated.timing(exit, {
        toValue: 0,
        duration: 160,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }).start(() => onComplete());
    }, 680);

    return () => {
      clearTimeout(t);
    };
  }, [visible, onComplete, enter, progress, exit]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.root, { opacity: exit }]}>
      <Pressable style={styles.center} onPress={onComplete} accessibilityLabel="Skip intro">
        <Animated.View
          style={{
            alignItems: 'center',
            opacity: enter,
            transform: [
              { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) },
            ],
          }}
        >
          <View style={styles.logoShell}>
            <Image source={require('../../../assets/icon.png')} style={styles.logo} />
          </View>

          <Text style={styles.wordmark}>Folio</Text>
          <Text style={styles.tagline}>Document Studio</Text>

          <View style={styles.track}>
            <Animated.View
              style={[
                styles.fill,
                {
                  transform: [
                    { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-132, 0] }) },
                  ],
                },
              ]}
            />
          </View>
        </Animated.View>

        <Text style={styles.footer}>Offline workspace</Text>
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
    backgroundColor: '#0B0D12',
    zIndex: 1000,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  logoShell: {
    width: 72,
    height: 72,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: '#13161E',
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  wordmark: {
    marginTop: 18,
    color: '#F1F4F9',
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.9,
  },
  tagline: {
    marginTop: 4,
    color: '#6E778B',
    fontSize: 13.5,
    fontWeight: '500',
  },
  track: {
    marginTop: 22,
    width: 132,
    height: 2.5,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  fill: {
    width: 132,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: '#5B8DEF',
  },
  footer: {
    position: 'absolute',
    bottom: 42,
    color: 'rgba(241, 244, 249, 0.35)',
    fontSize: 12,
    fontWeight: '500',
  },
});
