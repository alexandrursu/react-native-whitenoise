import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { MAX_NAME_LENGTH } from './soundName';
import { colors, shared } from './styles';

type Props = {
  initialName: string;
  removeLabel: string;
  onSave: (name: string) => void;
  onRemove: () => void;
};

export function NameForm({ initialName, removeLabel, onSave, onRemove }: Props) {
  const [name, setName] = useState(initialName);
  const trimmed = name.trim();

  return (
    <View style={[shared.card, styles.form]}>
      <Text style={shared.text}>Name</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        maxLength={MAX_NAME_LENGTH}
        returnKeyType="done"
        selectionColor={colors.accent}
        testID="sound-name"
        accessibilityLabel="Name"
        style={styles.input}
      />
      <Button label="Save" testID="save-sound" disabled={!trimmed} onPress={() => onSave(trimmed)} />
      <Button label={removeLabel} testID="remove-sound" quiet onPress={onRemove} />
    </View>
  );
}

type ButtonProps = {
  label: string;
  testID: string;
  onPress: () => void;
  disabled?: boolean;
  /** Text only, for the less important choice. */
  quiet?: boolean;
};

export function Button({ label, testID, onPress, disabled = false, quiet = false }: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        !quiet && styles.filled,
        (pressed || disabled) && shared.pressed,
      ]}>
      <Text style={[shared.text, shared.strong]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  form: { padding: 20, gap: 12 },
  input: {
    color: '#fff',
    fontSize: 18,
    minHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: '#fff',
  },
  button: { minHeight: 48, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  filled: { backgroundColor: 'rgba(0,0,0,0.25)' },
});
