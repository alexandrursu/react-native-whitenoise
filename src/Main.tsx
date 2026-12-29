import FontAwesome from '@expo/vector-icons/FontAwesome';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddSoundScreen } from './AddSoundScreen';
import { CryTestScreen } from './CryTestScreen';
import { EditSoundScreen } from './EditSoundScreen';
import { GuideScreen } from './GuideScreen';
import { PlayerScreen } from './PlayerScreen';
import { SettingsScreen } from './SettingsScreen';
import { SOUNDS } from './sounds';
import { colors, shared } from './styles';
import { Toast } from './Toast';
import { useCryDetection } from './useCryDetection';
import type { OwnSounds } from './useOwnSounds';
import type { Settings, UpdateSettings } from './useSettings';
import { useSoundPlayer } from './useSoundPlayer';

const TITLES = {
  home: '',
  add: 'Add a Sound',
  edit: 'Edit Sound',
  settings: 'Settings',
  guide: 'Icons Guide',
  cryTest: 'Cry Detection Test',
};
type Screen = keyof typeof TITLES;

type Props = { settings: Settings; update: UpdateSettings; own: OwnSounds };

export function Main({ settings, update, own }: Props) {
  const [screen, setScreen] = useState<Screen>('home');
  const [editingId, setEditingId] = useState<string | null>(null);
  const ownSounds = own.sounds ?? [];
  const sounds = [...SOUNDS, ...ownSounds];
  const editing = ownSounds.find((sound) => sound.id === editingId);
  const insets = useSafeAreaInsets();
  const player = useSoundPlayer(settings, sounds);
  const detection = useCryDetection(() => {
    // Never play over a recording that is being made.
    if (!player.playing && screen !== 'add') player.play();
  });

  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const showToast = (message: string) => setToast({ id: Date.now(), message });

  const toggleCry = async () => {
    if (detection.listening) {
      update({ cryDetection: false });
      await detection.stop();
      showToast('Cry detection is off.');
      return;
    }
    const started = await detection.start();
    update({ cryDetection: started });
    if (started) {
      showToast(`Cry detection is on. ${player.current.name} will play if your baby cries.`);
    }
  };

  const toggleAutoStop = () => {
    const autoStop = !settings.autoStop;
    update({ autoStop });
    showToast(
      autoStop
        ? `The sound will stop after ${settings.autoStopMinutes} minutes.`
        : 'The sound will play until you stop it.',
    );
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
          {toast ? '' : TITLES[screen]}
        </Text>
      </View>

      <View style={styles.fill}>
        {screen === 'home' ? (
          <PlayerScreen
            player={player}
            sounds={sounds}
            ownSounds={ownSounds}
            settings={settings}
            update={update}
            listening={detection.listening}
            onToggleCry={toggleCry}
            onToggleAutoStop={toggleAutoStop}
            onAdd={() => {
              player.pause();
              setScreen('add');
            }}
            onEdit={(id) => {
              setEditingId(id);
              setScreen('edit');
            }}
          />
        ) : screen === 'add' ? (
          <AddSoundScreen
            keepMicrophone={detection.listening}
            onSave={own.add}
            onClose={() => setScreen('home')}
          />
        ) : screen === 'edit' && editing ? (
          <EditSoundScreen
            name={editing.name}
            onRename={(name) => {
              own.rename(editing.id, name);
              setScreen('home');
            }}
            onDelete={() => {
              setScreen('home');
              player.forget(editing);
              if (settings.favoriteId === editing.id) update({ favoriteId: SOUNDS[0].id });
              own.remove(editing.id);
            }}
          />
        ) : screen === 'settings' ? (
          <SettingsScreen
            settings={settings}
            update={update}
            listening={detection.listening}
            onToggleCry={toggleCry}
            onToggleAutoStop={toggleAutoStop}
          />
        ) : screen === 'guide' ? (
          <GuideScreen onOpenCryTest={() => setScreen('cryTest')} />
        ) : screen === 'cryTest' ? (
          <CryTestScreen
            detection={detection}
            soundName={player.current.name}
            onToggleCry={toggleCry}
          />
        ) : null}
      </View>

      {/* Hidden while adding a sound, so a stray tap cannot lose a recording. */}
      {screen === 'add' ? null : (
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
      )}

      {toast ? (
        <Toast key={toast.id} message={toast.message} onDone={() => setToast(null)} />
      ) : null}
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
