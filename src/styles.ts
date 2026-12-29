import { StyleSheet } from 'react-native';

export const colors = { accent: '#5FF2D6' };

export const shared = StyleSheet.create({
  title: { color: '#fff', fontSize: 30, fontWeight: '700' },
  subtitle: { color: 'rgba(255,255,255,0.75)', fontSize: 15 },
  error: { color: '#FFD0C8', fontSize: 15 },
  pressed: { opacity: 0.6 },
  row: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: 'rgba(255,255,255,0.1)',
    gap: 2,
  },
  rowSelected: { borderColor: colors.accent, backgroundColor: 'rgba(95,242,214,0.16)' },
  rowTitle: { color: '#fff', fontSize: 17, fontWeight: '600' },
});
