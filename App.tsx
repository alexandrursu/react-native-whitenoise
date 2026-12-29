import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { ImageBackground, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Main } from './src/Main';
import { colors } from './src/styles';
import { useSettings } from './src/useSettings';

export default function App() {
  const { settings, update } = useSettings();

  return (
    <SafeAreaProvider>
      <ImageBackground source={require('./assets/images/mountain.jpg')} style={styles.fill}>
        <LinearGradient
          colors={colors.gradient}
          start={{ x: 0, y: 0.1 }}
          end={{ x: 0.1, y: 1 }}
          style={styles.fill}>
          {settings ? <Main settings={settings} update={update} /> : null}
        </LinearGradient>
      </ImageBackground>
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
