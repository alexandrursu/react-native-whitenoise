import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { colors, shared } from './styles';

const RADIUS = 40;
const STROKE = 3;
const RING = RADIUS - STROKE / 2;
const LENGTH = 2 * Math.PI * RING;

type Props = { playing: boolean; progress: number; onPress: () => void };

export function PlayButton({ playing, progress, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      testID="play-toggle"
      accessibilityRole="button"
      accessibilityLabel={playing ? 'Pause' : 'Play'}
      style={({ pressed }) => [styles.button, pressed && shared.pressed]}>
      <Blob moving={playing} />
      <View style={styles.face}>
        <Svg width={RADIUS * 2} height={RADIUS * 2} style={styles.ring}>
          {/* The bright ring empties as the timer runs down. */}
          <Circle
            cx={RADIUS}
            cy={RADIUS}
            r={RING}
            stroke={colors.accent}
            strokeWidth={STROKE}
            fill="none"
            strokeDasharray={`${LENGTH * (1 - progress)} ${LENGTH}`}
            transform={`rotate(-90 ${RADIUS} ${RADIUS}) translate(0 ${RADIUS * 2}) scale(1 -1)`}
          />
        </Svg>
        <View style={styles.icon}>
          <MaterialIcons name={playing ? 'pause' : 'play-arrow'} size={28} color="#fff" />
        </View>
      </View>
    </Pressable>
  );
}

/** The soft yellow-green shape that wobbles while a sound plays. */
function Blob({ moving }: { moving: boolean }) {
  const [spin] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!moving) return;
    let cancelled = false;
    let animation: Animated.CompositeAnimation | undefined;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (cancelled || reduceMotion) return;
      spin.setValue(0);
      animation = Animated.loop(
        Animated.timing(spin, {
          toValue: 4,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );
      animation.start();
    });
    return () => {
      cancelled = true;
      animation?.stop();
    };
  }, [moving, spin]);

  const inputRange = [0, 1, 2, 3, 4];
  const scale = spin.interpolate({ inputRange, outputRange: [1, 1.05, 1.1, 1.05, 1] });
  const transform = [
    { skewX: spin.interpolate({ inputRange, outputRange: ['5deg', '3deg', '0deg', '3deg', '5deg'] }) },
    { skewY: spin.interpolate({ inputRange, outputRange: ['0deg', '3deg', '5deg', '3deg', '0deg'] }) },
    { scale },
  ];

  return (
    <Animated.View style={[styles.blob, { transform }]} pointerEvents="none">
      <Svg width={150} height={150}>
        <Defs>
          <LinearGradient id="blob" gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={120} y2={0}>
            <Stop offset={0} stopColor="#f5ff5b" />
            <Stop offset={0.25} stopColor="#fdf659" />
            <Stop offset={0.75} stopColor="#82fc98" />
            <Stop offset={1} stopColor="#00ffd1" />
          </LinearGradient>
        </Defs>
        <Path
          d="M42 23C29 70 13 65 13 79C13 96 30 91 40 117C60 168 83 141 108 114C120 101 151 106 140 85C122 50 140 27 111 27C69 27 70 -2 43 22"
          fill="url(#blob)"
          stroke="rgba(255,255,255,0.5)"
        />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blob: { position: 'absolute', left: -25, top: -25 },
  face: {
    width: RADIUS * 2 + 12,
    height: RADIUS * 2 + 12,
    borderRadius: RADIUS + 6,
    backgroundColor: colors.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: { position: 'absolute', left: 6, top: 6 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
