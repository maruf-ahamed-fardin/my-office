import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleProp,
  ViewStyle,
} from 'react-native';

/* ==========================================================================
   PURPOSEFUL MOTION ENGINE (Emil Kowalski + Android Material Motion)
   - Strong custom ease-out curves (<220ms) for immediate perceived speed
   - Zero-overshoot fluid springs for interruptible navigation & press states
   - Automatic OS Reduce Motion compliance
   ========================================================================== */

export const NATIVE_DRIVER = Platform.OS !== 'web';

/** Strong ease-out: fast start for instant responsiveness, soft deceleration */
export const EASE_OUT_STRONG = Easing.bezier(0.23, 1, 0.32, 1);

/** Apple / Ionic drawer sheet curve */
export const EASE_DRAWER = Easing.bezier(0.32, 0.72, 0, 1);

export const SPRING = {
  /** Layout & sliding pill indicators — fluid, critically damped (no rubbery wobble) */
  gentle: { damping: 24, stiffness: 260, mass: 0.8 },
  /** Tactile button & card press feedback (scale 0.97) */
  snappy: { damping: 20, stiffness: 460, mass: 0.55 },
} as const;

let cachedReduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled?.()
  .then((v) => {
    cachedReduceMotion = Boolean(v);
  })
  .catch(() => {});

export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(cachedReduceMotion);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((v) => {
        cachedReduceMotion = Boolean(v);
        if (alive) setReduce(Boolean(v));
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v) => {
      cachedReduceMotion = Boolean(v);
      setReduce(Boolean(v));
    });
    return () => {
      alive = false;
      sub?.remove?.();
    };
  }, []);
  return reduce;
}

/** Fast, quiet section entrance — never keeps the user waiting on choreography. */
export const Reveal: React.FC<{
  index?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  distance?: number;
}> = ({ index = 0, children, style, distance = 8 }) => {
  const reduceMotion = useReduceMotion();
  const v = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      v.setValue(1);
      return;
    }
    Animated.timing(v, {
      toValue: 1,
      duration: 190,
      delay: Math.min(index, 4) * 32,
      easing: EASE_OUT_STRONG,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [v, index, reduceMotion]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0, 0.85, 1] }),
          transform: [
            {
              translateY: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

/** 0→1 fluid spring that follows a boolean — for active pills & rotating icons. */
export function useSpringToggle(on: boolean) {
  const reduceMotion = useReduceMotion();
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) {
      v.setValue(on ? 1 : 0);
      return;
    }
    Animated.spring(v, {
      toValue: on ? 1 : 0,
      useNativeDriver: NATIVE_DRIVER,
      ...SPRING.gentle,
    }).start();
  }, [on, v, reduceMotion]);
  return v;
}
