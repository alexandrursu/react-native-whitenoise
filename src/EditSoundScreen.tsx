import { Alert, ScrollView, StyleSheet } from 'react-native';

import { NameForm } from './NameForm';
import { shared } from './styles';

type Props = { name: string; onRename: (name: string) => void; onDelete: () => void };

export function EditSoundScreen({ name, onRename, onDelete }: Props) {
  const confirmDelete = () =>
    Alert.alert(`Delete “${name}”?`, 'This removes the sound from this app. It cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: onDelete },
    ]);

  return (
    <ScrollView
      contentContainerStyle={[shared.page, styles.content]}
      keyboardShouldPersistTaps="handled">
      <NameForm
        initialName={name}
        removeLabel="Delete sound"
        onSave={onRename}
        onRemove={confirmDelete}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({ content: { paddingVertical: 24 } });
