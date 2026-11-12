import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleProp, ViewStyle } from 'react-native';

/* Shared motion language: soft springs, short distances, no bounce on enter. */

export const NATIVE_DRIVER = Platform.OS !== 'web';

export const SPRING = {
  /** Entrances & layout */
  gentle: { damping: 22, stiffness: 190, mass: 1 },
  /** Press feedback */
  snappy: { damping: 18, stiffness: 420, mass: 0.6 },
} as const;

/** Fades + lifts children in, staggered by index. */
export const Reveal: React.FC<{
  index?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  distance?: number;
}> = ({ index = 0, children, style, distance = 14 }) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, {
      toValue: 1,
      delay: Math.min(index, 8) * 55,
      useNativeDriver: NATIVE_DRIVER,
      ...SPRING.gentle,
    }).start();
  }, [v, index]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 0.9, 1] }),
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

/** 0→1 spring that follows a boolean — for active indicators. */
export function useSpringToggle(on: boolean) {
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: on ? 1 : 0, useNativeDriver: NATIVE_DRIVER, ...SPRING.gentle }).start();
  }, [on, v]);
  return v;
}
