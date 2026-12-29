import Entypo from '@expo/vector-icons/Entypo';
import EvilIcons from '@expo/vector-icons/EvilIcons';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CryIcon } from './CryIcon';
import { colors, shared } from './styles';

const ITEMS: { key: string; icon: (color: string) => ReactNode; text: string }[] = [
  {
    key: 'cry',
    icon: (color) => <CryIcon size={28} color={color} />,
    text: 'Listens for a baby crying and starts the selected sound. Audio is checked on your phone and never saved or sent. This is not a baby monitor.',
  },
  {
    key: 'timer',
    icon: (color) => <Entypo name="stopwatch" size={28} color={color} />,
    text: 'Fades out and stops the sound after the time you choose.',
  },
  {
    key: 'autoplay',
    icon: (color) => <MaterialIcons name="playlist-play" size={30} color={color} />,
    text: 'Plays your favorite sound as soon as the app opens.',
  },
  {
    key: 'endless',
    icon: (color) => <Ionicons name="infinite" size={30} color={color} />,
    text: 'Plays until you stop it or close the app.',
  },
  {
    key: 'favorite',
    icon: (color) =>
      color === '#fff' ? (
        <EvilIcons name="heart" size={32} color={color} />
      ) : (
        <MaterialIcons name="favorite" size={26} color={color} />
      ),
    text: 'Makes a sound your favorite. It is ready to play when the app opens.',
  },
  {
    key: 'own',
    icon: (color) => <MaterialIcons name="add-circle-outline" size={28} color={color} />,
    text: 'Adds a sound file or a recording of your own. Your sounds stay on your phone.',
  },
];

export function GuideScreen({ onOpenCryTest }: { onOpenCryTest: () => void }) {
  return (
    <ScrollView contentContainerStyle={[shared.page, styles.list]}>
      {ITEMS.map(({ key, icon, text }) => (
        <View key={key} style={[shared.card, styles.item]}>
          <View style={styles.icons}>
            {icon('#fff')}
            {icon(colors.accent)}
          </View>
          <Text style={shared.text}>{text}</Text>
        </View>
      ))}
      <Text style={[shared.text, styles.credit]}>
        Mountain photo by eberhard grossgasteiger on Pexels
      </Text>
      {__DEV__ ? (
        <Pressable
          onPress={onOpenCryTest}
          testID="open-cry-test"
          accessibilityRole="button"
          hitSlop={12}>
          <Text style={[shared.text, styles.link]}>Cry detection test (development only)</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: { gap: 18, paddingVertical: 20 },
  item: { padding: 15, gap: 8, alignItems: 'center' },
  icons: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  credit: { textAlign: 'center', fontSize: 13 },
  link: { textAlign: 'center', textDecorationLine: 'underline' },
});
