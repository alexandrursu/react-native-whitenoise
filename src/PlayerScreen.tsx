import EvilIcons from '@expo/vector-icons/EvilIcons';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CryIcon } from './CryIcon';
import { PlayButton } from './PlayButton';
import type { Sound } from './sounds';
import { colors, shared } from './styles';
import { formatTime } from './timer';
import type { OwnSound } from './useOwnSounds';
import type { Settings, UpdateSettings } from './useSettings';
import type { SoundPlayer } from './useSoundPlayer';

type Props = {
  player: SoundPlayer;
  sounds: readonly Sound[];
  ownSounds: readonly OwnSound[];
  settings: Settings;
  update: UpdateSettings;
  listening: boolean;
  onToggleCry: () => void;
  onToggleAutoStop: () => void;
  onAdd: () => void;
  onEdit: (id: string) => void;
};

export function PlayerScreen({
  player,
  sounds,
  ownSounds,
  settings,
  update,
  listening,
  onToggleCry,
  onToggleAutoStop,
  onAdd,
  onEdit,
}: Props) {
  const { current, playing, started, error, remainingMs, progress, toggle, select } = player;
  const endless = !settings.autoStop;

  return (
    <View style={[shared.card, shared.page, styles.card]}>
      <View style={styles.center}>
        <Text style={[shared.text, shared.title]} accessibilityRole="header" numberOfLines={1}>
          {current.name}
        </Text>
        <Text style={shared.text}>{playing ? 'playing' : started ? 'paused' : 'stopped'}</Text>
        {error ? (
          <Text style={shared.text} accessibilityRole="alert">
            This sound could not be played.
          </Text>
        ) : null}
      </View>

      <View style={styles.controls}>
        <Pressable
          onPress={onToggleAutoStop}
          testID="endless-toggle"
          accessibilityRole="switch"
          accessibilityLabel="Continuous play"
          accessibilityState={{ checked: endless }}
          style={({ pressed }) => [styles.side, endless && styles.sideOn, pressed && shared.pressed]}>
          <Ionicons name="infinite" size={32} color={endless ? colors.accent : '#fff'} />
          <SideLabel text="Non-stop" />
        </Pressable>
        <PlayButton playing={playing} progress={progress} onPress={toggle} />
        <Pressable
          onPress={onToggleCry}
          testID="cry-toggle"
          accessibilityRole="switch"
          accessibilityLabel="Baby cry detection"
          accessibilityState={{ checked: listening }}
          style={({ pressed }) => [styles.side, listening && styles.sideOn, pressed && shared.pressed]}>
          <CryIcon size={28} color={listening ? colors.accent : '#fff'} />
          <SideLabel text={listening ? 'Listening' : 'Cry detection'} />
        </Pressable>
      </View>

      <Text style={[shared.text, styles.countdown]} testID="countdown">
        {remainingMs === null ? '--:--' : formatTime(remainingMs)}
      </Text>

      <View style={styles.separator}>
        <View style={styles.separatorBar} />
      </View>
      <ScrollView style={styles.list}>
        {sounds.map((sound) => {
          const active = playing && sound.id === current.id;
          const favorite = sound.id === settings.favoriteId;
          return (
            <View key={sound.id} style={styles.row}>
              <Pressable
                onPress={() => select(sound)}
                testID={`sound-${sound.id}`}
                accessibilityRole="button"
                accessibilityLabel={`${active ? 'Pause' : 'Play'} ${sound.name}`}
                style={({ pressed }) => [styles.rowMain, pressed && shared.pressed]}>
                <View style={[styles.rowIcon, active && styles.rowIconActive]}>
                  <MaterialIcons
                    name={active ? 'pause' : 'play-arrow'}
                    size={16}
                    color={active ? colors.accent : '#fff'}
                  />
                </View>
                <Text style={[shared.text, styles.name]} numberOfLines={1}>
                  {sound.name}
                </Text>
              </Pressable>
              {ownSounds.some((own) => own.id === sound.id) ? (
                <Pressable
                  onPress={() => onEdit(sound.id)}
                  testID={`edit-${sound.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${sound.name}`}
                  style={({ pressed }) => [styles.heart, pressed && shared.pressed]}>
                  <MaterialIcons name="more-horiz" size={22} color="#fff" />
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => update({ favoriteId: sound.id })}
                testID={`favorite-${sound.id}`}
                accessibilityRole="button"
                accessibilityLabel={`Favorite ${sound.name}`}
                accessibilityState={{ selected: favorite }}
                style={({ pressed }) => [styles.heart, pressed && shared.pressed]}>
                {favorite ? (
                  <MaterialIcons name="favorite" size={20} color={colors.accent} />
                ) : (
                  <EvilIcons name="heart" size={26} color="#fff" />
                )}
              </Pressable>
            </View>
          );
        })}
        <Pressable
          onPress={onAdd}
          testID="add-sound"
          accessibilityRole="button"
          style={({ pressed }) => [styles.rowMain, pressed && shared.pressed]}>
          <View style={styles.rowIcon}>
            <MaterialIcons name="add" size={16} color="#fff" />
          </View>
          <Text style={shared.text}>Add your own sound</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function SideLabel({ text }: { text: string }) {
  return (
    <Text style={[shared.text, styles.sideLabel]} maxFontSizeMultiplier={1.3}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, padding: 20 },
  center: { alignItems: 'center', gap: 2 },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 48,
    marginBottom: 44,
  },
  side: {
    width: 76,
    minHeight: 76,
    marginHorizontal: -8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  // Dark behind the green, so it is easy to see which buttons are on.
  sideOn: { backgroundColor: 'rgba(22, 13, 51, 0.6)' },
  sideLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  countdown: {
    fontSize: 20,
    fontWeight: '300',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  separator: {
    height: 12,
    marginTop: 20,
    backgroundColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  separatorBar: { width: '15%', height: 2, backgroundColor: 'rgba(255,255,255,0.8)' },
  list: { flex: 1 },
  row: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  name: { flexShrink: 1 },
  rowMain: {
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 5,
    gap: 15,
  },
  rowIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconActive: { borderColor: colors.accent },
  heart: { width: 44, height: 50, alignItems: 'center', justifyContent: 'center' },
});
