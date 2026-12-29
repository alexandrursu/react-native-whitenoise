import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CRY_THRESHOLD } from './cryRule';
import { colors, shared } from './styles';
import type { CryDetection } from './useCryDetection';

type Props = { detection: CryDetection; soundName: string; onBack: () => void };

/** Prototype screen for checking detection on a real phone. Not part of the final design. */
export function CryTestScreen({ detection, soundName, onBack }: Props) {
  const { available, listening, result, windows, longestGapMs, cries, error } = detection;
  const percent = Math.round((result?.crying ?? 0) * 100);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Pressable onPress={onBack} testID="back" accessibilityRole="button" hitSlop={12}>
        <Text style={styles.link}>Back to sounds</Text>
      </Pressable>
      <View style={styles.gap}>
        <Text style={shared.title} accessibilityRole="header">
          Cry detection test
        </Text>
        <Text style={shared.subtitle}>
          Plays {soundName} when it hears a baby crying. Audio is checked on this phone and never
          saved or sent.
        </Text>
      </View>

      <Pressable
        onPress={listening ? detection.stop : detection.start}
        disabled={!available}
        testID="listen-toggle"
        accessibilityRole="button"
        style={({ pressed }) => [
          shared.row,
          listening && shared.rowSelected,
          (pressed || !available) && shared.pressed,
        ]}>
        <Text style={shared.rowTitle}>
          {!available
            ? 'Not available on this device yet'
            : listening
              ? 'Listening. Tap to stop'
              : 'Start listening'}
        </Text>
      </Pressable>
      {error ? (
        <Text style={shared.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <View style={shared.row}>
        <Text style={shared.rowTitle}>Crying: {percent}%</Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${percent}%` }]} />
          <View style={styles.threshold} />
        </View>
        <Text style={shared.subtitle}>
          Hears: {result ? `${result.topLabel.replaceAll('_', ' ')} (${Math.round(result.topConfidence * 100)}%)` : 'nothing yet'}
        </Text>
        <Text style={shared.subtitle}>
          Checks: {windows}, longest gap: {(longestGapMs / 1000).toFixed(1)} s
        </Text>
      </View>

      <View style={shared.row}>
        <Text style={shared.rowTitle}>Cries detected: {cries.length}</Text>
        {cries.slice(0, 20).map((time) => (
          <Text key={time.getTime()} style={shared.subtitle}>
            {time.toLocaleTimeString()}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24, gap: 18 },
  gap: { gap: 6 },
  link: { color: colors.accent, fontSize: 16 },
  track: { height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.15)', marginVertical: 8 },
  fill: { height: 12, borderRadius: 6, backgroundColor: colors.accent },
  threshold: {
    position: 'absolute',
    left: `${CRY_THRESHOLD * 100}%`,
    top: -3,
    width: 2,
    height: 18,
    backgroundColor: '#fff',
  },
});
