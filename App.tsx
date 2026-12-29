import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { CryTestScreen } from './src/CryTestScreen';
import { PlayerScreen } from './src/PlayerScreen';
import { useCryDetection } from './src/useCryDetection';
import { useSoundPlayer } from './src/useSoundPlayer';

export default function App() {
  const [screen, setScreen] = useState<'player' | 'cryTest'>('player');
  const player = useSoundPlayer();
  const detection = useCryDetection(() => {
    if (!player.playing) player.play();
  });

  return (
    <SafeAreaProvider>
      <LinearGradient colors={['#0B6E6A', '#2B1B5E', '#160D33']} style={styles.fill}>
        <SafeAreaView style={styles.fill}>
          {screen === 'player' ? (
            <PlayerScreen
              player={player}
              listening={detection.listening}
              onOpenCryTest={() => setScreen('cryTest')}
            />
          ) : (
            <CryTestScreen
              detection={detection}
              soundName={player.current.name}
              onBack={() => setScreen('player')}
            />
          )}
        </SafeAreaView>
      </LinearGradient>
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
