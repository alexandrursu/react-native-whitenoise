import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';

import { SOUNDS, type Sound } from './sounds';
import { elapsedMs, fadeVolume, newTimer, pauseTimer, startTimer } from './timer';
import type { Settings } from './useSettings';

/** Shares one audio session between playback and, when needed, the microphone. */
export function configureAudio(allowsRecording: boolean) {
  return setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: true,
    interruptionMode: 'doNotMix',
    allowsRecording,
  });
}

export function useSoundPlayer(settings: Settings, sounds: readonly Sound[]) {
  const [firstSound] = useState<Sound>(
    () => sounds.find((sound) => sound.id === settings.favoriteId) ?? SOUNDS[0],
  );
  const [currentId, setCurrentId] = useState(firstSound.id);
  const current = sounds.find((sound) => sound.id === currentId) ?? SOUNDS[0];
  // The player is created once with the first sound; later sounds use replace().
  // Keeping the session active lets a paused sound be resumed from the lock screen.
  const player = useAudioPlayer(firstSound.source, { keepAudioSessionActive: true });
  const { playing, error } = useAudioPlayerStatus(player);

  const limitMs = settings.autoStop ? settings.autoStopMinutes * 60_000 : null;
  const timer = useRef(newTimer);
  const [playedMs, setPlayedMs] = useState(0);

  const resetTimer = () => {
    timer.current = newTimer;
    setPlayedMs(0);
    player.volume = 1;
  };

  useEffect(() => {
    player.loop = true;
    configureAudio(false).catch((cause) => console.warn('Could not configure audio', cause));
  }, [player]);

  // A new time limit starts a fresh countdown.
  useEffect(resetTimer, [player, limitMs]);

  useEffect(() => {
    if (!playing) return;
    timer.current = startTimer(timer.current, Date.now());

    const tick = () => {
      // A reset leaves the timer stopped, so make sure it runs while sound plays.
      timer.current = startTimer(timer.current, Date.now());
      const played = elapsedMs(timer.current, Date.now());
      if (limitMs !== null && played >= limitMs) {
        player.pause();
        resetTimer();
        return;
      }
      if (limitMs !== null) player.volume = fadeVolume(limitMs - played);
      setPlayedMs(played);
    };
    tick();
    // JavaScript timers pause on Android while the phone is locked, but the player keeps reporting.
    const updates = player.addListener('playbackStatusUpdate', tick);
    return () => {
      updates.remove();
      timer.current = pauseTimer(timer.current, Date.now());
    };
  }, [player, playing, limitMs]);

  const start = (sound: Sound) => {
    // Android needs active lock screen controls to keep playing in the background.
    player.setActiveForLockScreen(
      true,
      { title: sound.name, artist: 'White Noise' },
      { isLiveStream: true }, // hides the progress bar, which means nothing for a loop
    );
    player.play();
  };

  const play = () => start(current);

  const pause = () => player.pause();

  const toggle = () => {
    if (playing) {
      pause();
    } else {
      play();
    }
  };

  const load = (sound: Sound) => {
    resetTimer();
    setCurrentId(sound.id);
    player.replace(sound.source);
  };

  const select = (sound: Sound) => {
    if (sound.id === current.id) {
      toggle();
      return;
    }
    load(sound);
    start(sound);
  };

  /** Call before deleting a sound, so its file is no longer in use. */
  const forget = (sound: Sound) => {
    if (sound.id !== current.id) return;
    pause();
    load(SOUNDS[0]);
  };

  return {
    current,
    playing,
    error,
    /** Time until the sound stops, or null when it plays until stopped by hand. */
    remainingMs: limitMs === null ? null : Math.max(0, limitMs - playedMs),
    progress: limitMs === null ? 0 : Math.min(1, playedMs / limitMs),
    started: playing || playedMs > 0,
    play,
    pause,
    toggle,
    select,
    forget,
  };
}

export type SoundPlayer = ReturnType<typeof useSoundPlayer>;
