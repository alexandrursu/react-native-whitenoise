import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';

import { SOUNDS } from './sounds';

export type Settings = {
  cryDetection: boolean;
  autoStop: boolean;
  autoStopMinutes: number;
  autoPlay: boolean;
  favoriteId: string;
};

export const MIN_MINUTES = 3;
export const MAX_MINUTES = 60;

const KEY = 'settings';
const defaults: Settings = {
  cryDetection: false,
  autoStop: true,
  autoStopMinutes: 30,
  autoPlay: false,
  favoriteId: SOUNDS[0].id,
};

/** `settings` is null until the saved values have been read. */
export function useSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const latest = useRef(defaults);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => (saved ? { ...defaults, ...JSON.parse(saved) } : defaults))
      .catch(() => defaults)
      .then((loaded: Settings) => {
        latest.current = loaded;
        setSettings(loaded);
      });
  }, []);

  const update = (changes: Partial<Settings>) => {
    latest.current = { ...latest.current, ...changes };
    setSettings(latest.current);
    AsyncStorage.setItem(KEY, JSON.stringify(latest.current)).catch((error) =>
      console.warn('Could not save settings', error),
    );
  };

  return { settings, update };
}

export type UpdateSettings = ReturnType<typeof useSettings>['update'];
