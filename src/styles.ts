import { StyleSheet } from 'react-native';

// Colors from the original 2018 design.
export const colors = {
  accent: '#00ffbf',
  header: 'rgb(3, 218, 198)',
  gradient: ['rgba(3, 218, 198, 0.8)', 'rgba(98, 0, 238, 0.5)'] as const,
  card: 'rgba(255,255,255,0.3)',
  line: 'rgba(255,255,255,0.3)',
  button: '#a1dfdc',
};

export const shared = StyleSheet.create({
  text: {
    color: '#fff',
    fontSize: 15,
    textShadowColor: 'rgba(0,0,0,0.25)',
    textShadowOffset: { width: 0, height: 0.5 },
    textShadowRadius: 3,
  },
  title: { fontSize: 18, fontWeight: '500' },
  strong: { fontWeight: '600' },
  card: { backgroundColor: colors.card, borderRadius: 5 },
  page: { width: '84%', maxWidth: 480, alignSelf: 'center' },
  pressed: { opacity: 0.6 },
});
