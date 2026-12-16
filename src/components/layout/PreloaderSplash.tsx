import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { fontWeightStyle } from '../../theme/theme';
import { FolioBrandMark } from '../icons/StudioIcons';
import { EASE_OUT_STRONG, useReduceMotion } from '../ui/motion';

interface PreloaderSplashProps {
  visible: boolean;
  onComplete: () => void;
}

/**
 * Minimalist architectural launch curtain (540ms total — effortless speed).
 * Authored SVG mark + Plus Jakarta Sans wordmark + hairline optical thread.
 */
export const PreloaderSplash: React.FC<PreloaderSplashProps> = ({
  visible,
  onComplete,
}) => {
  const reduceMotion = useReduceMotion();
  const enter = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const exit = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!visible) return;
    if (reduceMotion) {
      const tFast = setTimeout(onComplete, 120);
      return () => clearTimeout(tFast);
    }

    enter.setValue(0);
    progress.setValue(0);
    exit.setValue(1);

    Animated.timing(enter, {
      toValue: 1,
      duration: 220,
      easing: EASE_OUT_STRONG,
      useNativeDriver: true,
    }).start();

    Animated.timing(progress, {
      toValue: 1,
      duration: 480,
      easing: EASE_OUT_STRONG,
      useNativeDriver: true,
    }).start();

    const t = setTimeout(() => {
      Animated.timing(exit, {
        toValue: 0,
        duration: 150,
        easing: EASE_OUT_STRONG,
        useNativeDriver: true,
      }).start(() => onComplete());
    }, 520);

    return () => clearTimeout(t);
  }, [visible, onComplete, enter, progress, exit, reduceMotion]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.root, { opacity: exit }]}>
      <Pressable
        style={styles.center}
        onPress={onComplete}
        accessibilityLabel="Skip intro"
      >
        <Animated.View
          style={{
            alignItems: 'center',
            opacity: enter,
            transform: [
              {
                scale: enter.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.96, 1],
                }),
              },
              {
                translateY: enter.interpolate({
                  inputRange: [0, 1],
                  outputRange: [8, 0],
                }),
              },
            ],
          }}
        >
          <FolioBrandMark size={64} accent="#688EFF" />
          <Text style={[fontWeightStyle('700'), styles.wordmark]}>Folio</Text>
          <Text style={[fontWeightStyle('500'), styles.tagline]}>
            Universal Document Studio
          </Text>

          <View style={styles.track}>
            <Animated.View
              style={[
                styles.fill,
                {
                  transform: [
                    {
                      translateX: progress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-112, 0],
                      }),
                    },
                  ],
                },
              ]}
            />
          </View>
        </Animated.View>

        <Text style={[fontWeightStyle('500'), styles.footer]}>
          On-device · Offline ready
        </Text>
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
    backgroundColor: '#0A0B0E',
    zIndex: 1000,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  wordmark: {
    marginTop: 18,
    color: '#F3F4F7',
    fontSize: 27,
    letterSpacing: -0.8,
  },
  tagline: {
    marginTop: 4,
    color: '#6E768A',
    fontSize: 13.5,
  },
  track: {
    marginTop: 22,
    width: 112,
    height: 2,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  fill: {
    width: 112,
    height: 2,
    borderRadius: 2,
    backgroundColor: '#688EFF',
  },
  footer: {
    position: 'absolute',
    bottom: 42,
    color: 'rgba(243, 244, 247, 0.34)',
    fontSize: 12,
    letterSpacing: 0.2,
  },
});
