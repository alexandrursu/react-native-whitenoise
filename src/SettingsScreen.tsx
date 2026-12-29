import Entypo from '@expo/vector-icons/Entypo';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Slider from '@react-native-community/slider';
import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BuggyIcon } from './BuggyIcon';
import { colors, shared } from './styles';
import { MAX_MINUTES, MIN_MINUTES, type Settings, type UpdateSettings } from './useSettings';

type Props = {
  settings: Settings;
  update: UpdateSettings;
  listening: boolean;
  onToggleCry: () => void;
};

export function SettingsScreen({ settings, update, listening, onToggleCry }: Props) {
  const [minutes, setMinutes] = useState(settings.autoStopMinutes);

  return (
    <ScrollView contentContainerStyle={[shared.page, styles.grid]}>
      <Tile
        name="Baby Cry Detection"
        icon={<BuggyIcon size={40} color="#fff" />}
        on={listening}
        onPress={onToggleCry}
        testID="setting-cry"
      />
      <Tile
        name="Auto Stop Timer"
        icon={<Entypo name="stopwatch" size={40} color="#fff" />}
        on={settings.autoStop}
        value={`${minutes} min`}
        onPress={() => update({ autoStop: !settings.autoStop })}
        testID="setting-auto-stop">
        {settings.autoStop ? (
          <Slider
            minimumValue={MIN_MINUTES}
            maximumValue={MAX_MINUTES}
            step={1}
            value={settings.autoStopMinutes}
            onValueChange={setMinutes}
            onSlidingComplete={(value) => update({ autoStopMinutes: value })}
            minimumTrackTintColor={colors.accent}
            maximumTrackTintColor="rgba(255,255,255,0.6)"
            thumbTintColor={colors.accent}
            accessibilityLabel="Minutes until the sound stops"
            style={styles.slider}
          />
        ) : null}
      </Tile>
      <Tile
        name="Auto Play on Start"
        icon={<MaterialIcons name="playlist-play" size={44} color="#fff" />}
        on={settings.autoPlay}
        onPress={() => update({ autoPlay: !settings.autoPlay })}
        testID="setting-auto-play"
      />
      <Tile
        name="Continuous Play"
        icon={<Ionicons name="infinite" size={44} color="#fff" />}
        on={!settings.autoStop}
        onPress={() => update({ autoStop: !settings.autoStop })}
        testID="setting-endless"
      />
    </ScrollView>
  );
}

type TileProps = {
  name: string;
  icon: ReactNode;
  on: boolean;
  /** Shown instead of "On". */
  value?: string;
  onPress: () => void;
  testID: string;
  children?: ReactNode;
};

function Tile({ name, icon, on, value = 'On', onPress, testID, children }: TileProps) {
  return (
    <View style={[shared.card, styles.tile]}>
      <Pressable
        onPress={onPress}
        testID={testID}
        accessibilityRole="switch"
        accessibilityLabel={name}
        accessibilityState={{ checked: on }}
        style={({ pressed }) => [styles.touch, pressed && shared.pressed]}>
        <View style={styles.icon}>{icon}</View>
        <Text style={[shared.text, shared.strong, styles.name]}>{name}</Text>
        <Text style={[shared.text, on && styles.on]}>{on ? value : 'Off'}</Text>
      </Pressable>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexGrow: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignContent: 'center',
    rowGap: 28,
    paddingVertical: 24,
  },
  tile: { width: '46%', minHeight: 176 },
  touch: { flexGrow: 1, alignItems: 'center', justifyContent: 'space-between', padding: 12, gap: 6 },
  icon: { height: 52, justifyContent: 'center' },
  name: { textAlign: 'center' },
  on: { color: colors.accent, fontWeight: '900' },
  slider: { height: 40, marginHorizontal: 8, marginBottom: 6 },
});
