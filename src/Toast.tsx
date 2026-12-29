import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, shared } from './styles';

const VISIBLE_MS = 3000;
const SLIDE_MS = 250;
const HIDDEN_Y = -160;

const hasGlass = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

type Props = { message: string; onDone: () => void };

/** A short message at the top that goes away by itself. Give it a new `key` for every message. */
export function Toast({ message, onDone }: Props) {
  const insets = useSafeAreaInsets();
  // Slides instead of fading, because glass does not show while it is partly transparent.
  const [translateY] = useState(() => new Animated.Value(HIDDEN_Y));

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(message);
    const slide = (toValue: number) =>
      Animated.timing(translateY, { toValue, duration: SLIDE_MS, useNativeDriver: true });
    const animation = Animated.sequence([slide(0), Animated.delay(VISIBLE_MS), slide(HIDDEN_Y)]);
    animation.start(({ finished }) => {
      if (finished) onDone();
    });
    return () => animation.stop();
    // Runs once: every message is a new toast.
  }, []);

  const text = <Text style={styles.text}>{message}</Text>;

  return (
    <Animated.View
      style={[shared.page, styles.position, { top: insets.top + 2, transform: [{ translateY }] }]}
      pointerEvents="none">
      {hasGlass ? (
        <GlassView glassEffectStyle="clear" tintColor={colors.card} style={styles.box}>
          {text}
        </GlassView>
      ) : (
        <View style={[styles.box, styles.plain]}>{text}</View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  position: { position: 'absolute' },
  box: { borderRadius: 18, paddingVertical: 8, paddingHorizontal: 18 },
  plain: { backgroundColor: colors.card },
  // Dark, because white is too faint on light glass over the teal header.
  text: { color: '#160D33', fontSize: 15, fontWeight: '600', textAlign: 'center' },
});
