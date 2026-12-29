import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { View } from 'react-native';

type Props = { size: number; color: string };

/** A baby's face with a small signal above it, used for cry detection. */
export function CryIcon({ size, color }: Props) {
  return (
    <View>
      <MaterialCommunityIcons name="baby-face-outline" size={size} color={color} />
      <MaterialIcons
        name="wifi"
        size={size * 0.45}
        color={color}
        style={{
          position: 'absolute',
          top: -size * 0.24,
          right: -size * 0.24,
          transform: [{ rotate: '45deg' }],
        }}
      />
    </View>
  );
}
