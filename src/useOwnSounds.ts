import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';

import SoundLoop from '../modules/sound-loop';
import type { Sound } from './sounds';

export type OwnSound = Sound & { fileName: string };

// Only file names are saved, because the app's folder can move when the app is updated.
type Saved = { id: string; name: string; fileName: string };

const KEY = 'ownSounds';
const folder = new Directory(Paths.document, 'sounds');

const toSound = (saved: Saved): OwnSound => ({
  ...saved,
  source: new File(folder, saved.fileName).uri,
});

const MESSAGES: Record<string, string> = {
  ERR_LOOP_UNREADABLE: 'This file could not be read as a sound. Try an MP3, M4A or WAV file.',
  ERR_LOOP_TOO_SHORT: 'The sound is too short. It needs to be at least 3 seconds long.',
  ERR_LOOP_SILENT: 'No sound was heard in this file.',
};

export function soundErrorMessage(error: unknown) {
  const code = (error as { code?: string } | null)?.code ?? '';
  return MESSAGES[code] ?? 'Something went wrong with this sound. Please try again.';
}

/** Makes a temporary copy that is ready to loop, and removes the original temporary file. */
export async function prepareSound(uri: string) {
  const original = new File(uri);
  const loop = new File(Paths.cache, `loop-${Date.now()}.wav`);
  try {
    // Without a loop maker, or for very long sounds, the file is used as it is.
    if (!SoundLoop || !(await SoundLoop.makeLoopAsync(original.uri, loop.uri))) return original;
  } catch (error) {
    deleteFile(original);
    deleteFile(loop);
    throw error;
  }
  deleteFile(original);
  return loop;
}

export function deleteFile(file: File) {
  try {
    if (file.exists) file.delete();
  } catch (error) {
    console.warn('Could not delete a file', error);
  }
}

/** Sounds the user imported or recorded. `sounds` is null until they have been read. */
export function useOwnSounds() {
  const [sounds, setSounds] = useState<OwnSound[] | null>(null);
  const latest = useRef<OwnSound[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((json) => (json ? (JSON.parse(json) as Saved[]).map(toSound) : []))
      .catch((error): OwnSound[] => {
        console.warn('Could not read your sounds', error);
        return [];
      })
      .then((loaded) => {
        latest.current = loaded;
        setSounds(loaded);
      });
  }, []);

  const store = async (next: OwnSound[]) => {
    const saved: Saved[] = next.map(({ id, name, fileName }) => ({ id, name, fileName }));
    await AsyncStorage.setItem(KEY, JSON.stringify(saved));
    latest.current = next;
    setSounds(next);
  };

  /** Moves a prepared file into the app's own folder and adds it to the list. */
  const add = async (file: File, name: string) => {
    folder.create({ intermediates: true, idempotent: true });
    const id = `own-${Date.now()}`;
    const fileName = `${id}${file.extension}`;
    await file.move(new File(folder, fileName));
    await store([...latest.current, toSound({ id, name, fileName })]);
  };

  const rename = (id: string, name: string) =>
    store(latest.current.map((sound) => (sound.id === id ? { ...sound, name } : sound))).catch(
      (error) => console.warn('Could not rename the sound', error),
    );

  const remove = async (id: string) => {
    const sound = latest.current.find((item) => item.id === id);
    if (!sound) return;
    try {
      await store(latest.current.filter((item) => item.id !== id));
      deleteFile(new File(folder, sound.fileName));
    } catch (error) {
      console.warn('Could not delete the sound', error);
    }
  };

  return { sounds, add, rename, remove };
}

export type OwnSounds = ReturnType<typeof useOwnSounds>;
