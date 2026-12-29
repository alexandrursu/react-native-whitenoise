import FontAwesome from '@expo/vector-icons/FontAwesome';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CryTestScreen } from './CryTestScreen';
import { GuideScreen } from './GuideScreen';
import { PlayerScreen } from './PlayerScreen';
import { SettingsScreen } from './SettingsScreen';
import { colors, shared } from './styles';
import { useCryDetection } from './useCryDetection';
import type { Settings, UpdateSettings } from './useSettings';
import { useSoundPlayer } from './useSoundPlayer';

const TITLES = { home: '', settings: 'Settings', guide: 'Icons Guide', cryTest: 'Cry Detection Test' };
type Screen = keyof typeof TITLES;

export function Main({ settings, update }: { settings: Settings; update: UpdateSettings }) {
  const [screen, setScreen] = useState<Screen>('home');
  const insets = useSafeAreaInsets();
  const player = useSoundPlayer(settings);
  const detection = useCryDetection(() => {
    if (!player.playing) player.play();
  });

  const toggleCry = async () => {
    if (detection.listening) {
      update({ cryDetection: false });
      await detection.stop();
    } else {
      update({ cryDetection: await detection.start() });
    }
  };

  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    const open = async () => {
      if (settings.cryDetection) await detection.start();
      if (settings.autoPlay) player.play();
    };
    open();
  });

  useEffect(() => {
    if (detection.error) Alert.alert('Cry detection', detection.error);
  }, [detection.error]);

  const tab = (target: Screen, label: string, icon: (color: string) => ReactNode) => (
    <Pressable
      onPress={() => setScreen(target)}
      testID={`tab-${target}`}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: screen === target }}
      style={({ pressed }) => [styles.tab, pressed && shared.pressed]}>
      {icon(screen === target ? colors.accent : '#fff')}
    </Pressable>
  );

  return (
    <View style={styles.fill}>
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <Text style={[shared.text, styles.headerTitle]} accessibilityRole="header">
          {TITLES[screen]}
        </Text>
      </View>

      <View style={styles.fill}>
        {screen === 'home' ? (
          <PlayerScreen
            player={player}
            settings={settings}
            update={update}
            listening={detection.listening}
            onToggleCry={toggleCry}
          />
        ) : screen === 'settings' ? (
          <SettingsScreen
            settings={settings}
            update={update}
            listening={detection.listening}
            onToggleCry={toggleCry}
          />
        ) : screen === 'guide' ? (
          <GuideScreen onOpenCryTest={() => setScreen('cryTest')} />
        ) : (
          <CryTestScreen
            detection={detection}
            soundName={player.current.name}
            onToggleCry={toggleCry}
          />
        )}
      </View>

      <View style={[styles.tabs, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        {tab('home', 'Sounds', (color) => (
          <MaterialIcons name="home" size={26} color={color} />
        ))}
        {tab('settings', 'Settings', (color) => (
          <MaterialIcons name="settings" size={26} color={color} />
        ))}
        {tab('guide', 'Icons guide', (color) => (
          <FontAwesome name="info-circle" size={26} color={color} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { backgroundColor: colors.header, alignItems: 'center' },
  headerTitle: { height: 44, lineHeight: 44, fontSize: 17, fontWeight: '600' },
  tabs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 38,
    paddingTop: 6,
  },
  tab: { width: 50, height: 48, alignItems: 'center', justifyContent: 'center' },
});
