import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  useAudioRecorder,
  useAudioRecorderState,
  type AudioRecorder,
} from 'expo-audio';
import { getDocumentAsync } from 'expo-document-picker';
import type { File } from 'expo-file-system';
import { useKeepAwake } from 'expo-keep-awake';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, NameForm } from './NameForm';
import { soundNameFromFile } from './soundName';
import { colors, shared } from './styles';
import { formatTime } from './timer';
import { deleteFile, prepareSound, soundErrorMessage } from './useOwnSounds';
import { configureAudio } from './useSoundPlayer';

const MAX_RECORDING_SECONDS = 600;
const RECORDING = { ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true };

type Step =
  | { name: 'choose' }
  | { name: 'recording' }
  | { name: 'preparing' }
  | { name: 'naming'; file: File; suggestion: string };

type Props = {
  /** Cry detection is on, so the microphone must stay available afterwards. */
  keepMicrophone: boolean;
  onSave: (file: File, name: string) => Promise<void>;
  onClose: () => void;
};

export function AddSoundScreen({ keepMicrophone, onSave, onClose }: Props) {
  const [step, setStep] = useState<Step>({ name: 'choose' });
  const [error, setError] = useState<string | null>(null);
  // Blocks double taps and makes sure one recording is only finished once.
  const busy = useRef(false);
  const recording = useRef(false);

  const fail = (message: string) => {
    setError(message);
    setStep({ name: 'choose' });
  };

  const prepare = async (uri: string, suggestion: string) => {
    setStep({ name: 'preparing' });
    try {
      setStep({ name: 'naming', file: await prepareSound(uri), suggestion });
    } catch (cause) {
      console.warn('Could not prepare the sound', cause);
      fail(soundErrorMessage(cause));
    }
  };

  const finishRecording = async (uri: string | null) => {
    if (!recording.current) return;
    recording.current = false;
    await configureAudio(keepMicrophone).catch((cause) =>
      console.warn('Could not configure audio', cause),
    );
    if (uri) {
      await prepare(uri, 'My recording');
    } else {
      fail('The recording could not be saved. Please try again.');
    }
  };

  const recorder = useAudioRecorder(RECORDING, (status) => {
    // Sent when the longest allowed time is reached or recording fails.
    if (status.isFinished) finishRecording(status.hasError ? null : (status.url ?? recorder.uri));
  });

  const once = async (action: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    try {
      await action();
    } catch (cause) {
      console.warn('Could not add the sound', cause);
      fail(soundErrorMessage(cause));
    } finally {
      busy.current = false;
    }
  };

  const importFile = () =>
    once(async () => {
      const result = await getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true });
      if (result.canceled) return;
      const [file] = result.assets;
      await prepare(file.uri, soundNameFromFile(file.name));
    });

  const startRecording = () =>
    once(async () => {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        fail('Allow microphone access for White Noise in your phone’s Settings to record.');
        return;
      }
      try {
        await configureAudio(true);
        await recorder.prepareToRecordAsync();
        recorder.recordForDuration(MAX_RECORDING_SECONDS);
        recording.current = true;
        setStep({ name: 'recording' });
      } catch (cause) {
        await configureAudio(keepMicrophone).catch(() => {});
        throw cause;
      }
    });

  const stopRecording = () =>
    once(async () => {
      await recorder.stop();
      await finishRecording(recorder.uri);
    });

  return (
    <ScrollView
      contentContainerStyle={[
        shared.page,
        styles.content,
        // Leaves room for the keyboard.
        step.name !== 'naming' && styles.centered,
      ]}
      keyboardShouldPersistTaps="handled">
      {error ? (
        <Text style={[shared.text, styles.center]} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      {step.name === 'choose' ? (
        <>
          <View style={styles.choices}>
            <Choice icon="audio-file" label="Choose a file" testID="import-sound" onPress={importFile} />
            <Choice icon="mic" label="Record a sound" testID="record-sound" onPress={startRecording} />
          </View>
          <Text style={[shared.text, styles.center]}>
            Your sounds stay on your phone. They repeat smoothly when they are between 3 seconds and
            10 minutes long.
          </Text>
          <Button label="Cancel" testID="cancel-add" quiet onPress={onClose} />
        </>
      ) : step.name === 'recording' ? (
        <Recording recorder={recorder} onStop={stopRecording} />
      ) : step.name === 'preparing' ? (
        <View style={[shared.card, styles.box]}>
          <ActivityIndicator color="#fff" size="large" />
          <Text style={shared.text}>Preparing your sound…</Text>
        </View>
      ) : (
        <NameForm
          initialName={step.suggestion}
          removeLabel="Discard"
          onSave={(name) =>
            once(async () => {
              await onSave(step.file, name);
              onClose();
            })
          }
          onRemove={() => {
            deleteFile(step.file);
            onClose();
          }}
        />
      )}
    </ScrollView>
  );
}

function Recording({ recorder, onStop }: { recorder: AudioRecorder; onStop: () => void }) {
  // Recording pauses if the phone locks itself.
  useKeepAwake();
  const { durationMillis, metering = -60 } = useAudioRecorderState(recorder, 200);
  const level = Math.min(1, Math.max(0, (metering + 60) / 60));

  return (
    <View style={[shared.card, styles.box]}>
      <Text style={shared.text}>Recording</Text>
      <Text style={[shared.text, styles.time]} testID="recording-time">
        {formatTime(durationMillis)}
      </Text>
      <View style={styles.track}>
        <View style={[styles.level, { width: `${level * 100}%` }]} />
      </View>
      <Pressable
        onPress={onStop}
        testID="stop-recording"
        accessibilityRole="button"
        accessibilityLabel="Stop recording"
        style={({ pressed }) => [styles.stop, pressed && shared.pressed]}>
        <MaterialIcons name="stop" size={40} color="#fff" />
      </Pressable>
      <Text style={[shared.text, styles.center]}>Stops by itself after 10 minutes.</Text>
    </View>
  );
}

type ChoiceProps = {
  icon: 'audio-file' | 'mic';
  label: string;
  testID: string;
  onPress: () => void;
};

function Choice({ icon, label, testID, onPress }: ChoiceProps) {
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      style={({ pressed }) => [shared.card, styles.choice, pressed && shared.pressed]}>
      <MaterialIcons name={icon} size={44} color="#fff" />
      <Text style={[shared.text, shared.strong, styles.center]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { gap: 24, paddingVertical: 24 },
  centered: { flexGrow: 1, justifyContent: 'center' },
  center: { textAlign: 'center' },
  choices: { flexDirection: 'row', justifyContent: 'space-between' },
  choice: {
    width: '46%',
    minHeight: 150,
    padding: 12,
    gap: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  box: { padding: 24, gap: 18, alignItems: 'center' },
  time: { fontSize: 40, fontWeight: '300', fontVariant: ['tabular-nums'] },
  track: {
    width: '100%',
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    overflow: 'hidden',
  },
  level: { height: 6, backgroundColor: colors.accent },
  stop: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
