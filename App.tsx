import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Image, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Main } from './src/Main';
import { colors } from './src/styles';
import { useOwnSounds } from './src/useOwnSounds';
import { useSettings } from './src/useSettings';

export default function App() {
  const { settings, update } = useSettings();
  const own = useOwnSounds();

  return (
    <SafeAreaProvider>
      <Image source={require('./assets/images/mountain.jpg')} style={styles.photo} />
      <LinearGradient
        colors={colors.gradient}
        start={{ x: 0, y: 0.1 }}
        end={{ x: 0.1, y: 1 }}
        style={styles.fill}>
        {settings && own.sounds ? <Main settings={settings} update={update} own={own} /> : null}
      </LinearGradient>
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  photo: { position: 'absolute', width: '100%', height: '100%' },
});
