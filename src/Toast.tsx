import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, Text } from 'react-native';

import { shared } from './styles';

const VISIBLE_MS = 3000;
const FADE_MS = 200;

type Props = { message: string; onDone: () => void };

/** A short message that goes away by itself. Give it a new `key` for every message. */
export function Toast({ message, onDone }: Props) {
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(message);
    const fade = (toValue: number) =>
      Animated.timing(opacity, { toValue, duration: FADE_MS, useNativeDriver: true });
    const animation = Animated.sequence([fade(1), Animated.delay(VISIBLE_MS), fade(0)]);
    animation.start(({ finished }) => {
      if (finished) onDone();
    });
    return () => animation.stop();
    // Runs once: every message is a new toast.
  }, []);

  return (
    <Animated.View style={[shared.page, styles.toast, { opacity }]} pointerEvents="none">
      <Text style={[shared.text, styles.text]}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    bottom: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 5,
    backgroundColor: 'rgba(22, 13, 51, 0.94)',
  },
  text: { textAlign: 'center' },
});
