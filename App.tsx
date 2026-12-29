import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { SOUNDS } from './src/sounds';
import { useSoundPlayer } from './src/useSoundPlayer';

export default function App() {
  return (
    <SafeAreaProvider>
      <LinearGradient colors={['#0B6E6A', '#2B1B5E', '#160D33']} style={styles.fill}>
        <SafeAreaView style={styles.fill}>
          <PlayerScreen />
        </SafeAreaView>
      </LinearGradient>
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}

function PlayerScreen() {
  const { current, playing, error, toggle, select } = useSoundPlayer();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {current.name}
        </Text>
        <Text style={styles.subtitle}>{playing ? 'Playing' : 'Paused'}</Text>
      </View>

      <Pressable
        onPress={toggle}
        testID="play-toggle"
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Pause' : 'Play'}
        style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}>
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
        <Text style={styles.error} accessibilityRole="alert">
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
                styles.row,
                selected && styles.rowSelected,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.rowTitle}>{sound.name}</Text>
              <Text style={styles.subtitle}>{sound.description}</Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 32,
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  header: { alignItems: 'center', gap: 4 },
  title: { color: '#fff', fontSize: 30, fontWeight: '700' },
  subtitle: { color: 'rgba(255,255,255,0.75)', fontSize: 15 },
  playButton: {
    width: 168,
    height: 168,
    borderRadius: 84,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 2,
    borderColor: '#5FF2D6',
  },
  pressed: { opacity: 0.6 },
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
  error: { color: '#FFD0C8', fontSize: 15 },
  list: { alignSelf: 'stretch', gap: 10 },
  row: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: 'rgba(255,255,255,0.1)',
    gap: 2,
  },
  rowSelected: { borderColor: '#5FF2D6', backgroundColor: 'rgba(95,242,214,0.16)' },
  rowTitle: { color: '#fff', fontSize: 17, fontWeight: '600' },
});
