import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { View } from 'react-native';

type Props = { size: number; color: string };

/** The baby buggy with a small signal above it, used for cry detection. */
export function BuggyIcon({ size, color }: Props) {
  return (
    <View>
      <MaterialIcons
        name="wifi"
        size={size * 0.4}
        color={color}
        style={{
          position: 'absolute',
          top: -size * 0.08,
          left: size * 0.1,
          transform: [{ rotate: '-45deg' }],
        }}
      />
      <MaterialCommunityIcons name="baby-buggy" size={size} color={color} />
    </View>
  );
}
