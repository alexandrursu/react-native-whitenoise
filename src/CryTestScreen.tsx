import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CRY_THRESHOLD } from '../modules/cry-detector';
import { colors, shared } from './styles';
import type { CryDetection } from './useCryDetection';

type Props = { detection: CryDetection; soundName: string; onToggleCry: () => void };

/** For checking detection on a real phone. Not meant for the released app. */
export function CryTestScreen({ detection, soundName, onToggleCry }: Props) {
  const { listening, result, windows, longestGapMs, cries } = detection;
  const percent = Math.round((result?.crying ?? 0) * 100);

  return (
    <ScrollView contentContainerStyle={[shared.page, styles.content]}>
      <Text style={shared.text}>Plays {soundName} when it hears a baby crying.</Text>
      <Pressable
        onPress={onToggleCry}
        testID="listen-toggle"
        accessibilityRole="switch"
        accessibilityState={{ checked: listening }}
        style={({ pressed }) => [shared.card, styles.box, pressed && shared.pressed]}>
        <Text style={[shared.text, shared.strong]}>
          {listening ? 'Listening. Tap to stop' : 'Start listening'}
        </Text>
      </Pressable>
      <View style={[shared.card, styles.box]}>
        <Text style={[shared.text, shared.strong]}>Crying: {percent}%</Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${percent}%` }]} />
          <View style={styles.threshold} />
        </View>
        <Text style={shared.text}>
          {result
            ? `Hears: ${result.topLabel.replaceAll('_', ' ')} (${Math.round(result.topConfidence * 100)}%)`
            : 'Hears: nothing yet'}
        </Text>
        <Text style={shared.text}>
          {`Checks: ${windows}, longest gap: ${(longestGapMs / 1000).toFixed(1)} s`}
        </Text>
      </View>
      <View style={[shared.card, styles.box]}>
        <Text style={[shared.text, shared.strong]}>Cries detected: {cries.length}</Text>
        {cries.slice(0, 20).map((time) => (
          <Text key={time.getTime()} style={shared.text}>
            {time.toLocaleTimeString()}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 18, paddingVertical: 20 },
  box: { padding: 15, gap: 4 },
  track: { height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.3)', marginVertical: 8 },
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
