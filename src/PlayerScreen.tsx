import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { SOUNDS } from './sounds';
import { colors, shared } from './styles';
import type { SoundPlayer } from './useSoundPlayer';

type Props = { player: SoundPlayer; listening: boolean; onOpenCryTest: () => void };

export function PlayerScreen({ player, listening, onOpenCryTest }: Props) {
  const { current, playing, error, toggle, select } = player;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={shared.title} accessibilityRole="header">
          {current.name}
        </Text>
        <Text style={shared.subtitle}>{playing ? 'Playing' : 'Paused'}</Text>
      </View>

      <Pressable
        onPress={toggle}
        testID="play-toggle"
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Pause' : 'Play'}
        style={({ pressed }) => [styles.playButton, pressed && shared.pressed]}>
        {playing ? (
          <View style={styles.pauseIcon}>
            <View style={styles.pauseBar} />
            <View style={styles.pauseBar} />
          </View>
        ) : (
          <View style={styles.playIcon} />
        )}
      </Pressable>

      {error ? (
        <Text style={shared.error} accessibilityRole="alert">
          This sound could not be played.
        </Text>
      ) : null}

      <View style={styles.list}>
        {SOUNDS.map((sound) => {
          const selected = sound.id === current.id;
          return (
            <Pressable
              key={sound.id}
              testID={`sound-${sound.id}`}
              onPress={() => select(sound)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                shared.row,
                selected && shared.rowSelected,
                pressed && shared.pressed,
              ]}>
              <Text style={shared.rowTitle}>{sound.name}</Text>
              <Text style={shared.subtitle}>{sound.description}</Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable onPress={onOpenCryTest} testID="open-cry-test" accessibilityRole="button" hitSlop={12}>
        <Text style={styles.link}>
          {listening ? 'Listening for crying' : 'Cry detection test'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 28,
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  header: { alignItems: 'center', gap: 4 },
  playButton: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 2,
    borderColor: colors.accent,
  },
  playIcon: {
    marginLeft: 12,
    borderTopWidth: 32,
    borderBottomWidth: 32,
    borderLeftWidth: 52,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: '#fff',
  },
  pauseIcon: { flexDirection: 'row', gap: 16 },
  pauseBar: { width: 16, height: 60, borderRadius: 4, backgroundColor: '#fff' },
  list: { alignSelf: 'stretch', gap: 10 },
  link: { color: colors.accent, fontSize: 16 },
});
