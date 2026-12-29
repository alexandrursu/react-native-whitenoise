import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useState } from 'react';

import { SOUNDS, type Sound } from './sounds';

/** Shares one audio session between playback and, when needed, the microphone. */
export function configureAudio(allowsRecording: boolean) {
  return setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: true,
    interruptionMode: 'doNotMix',
    allowsRecording,
  });
}

export function useSoundPlayer() {
  const [current, setCurrent] = useState<Sound>(SOUNDS[0]);
  // The player is created once with the first sound; later sounds use replace().
  // Keeping the session active lets a paused sound be resumed from the lock screen.
  const player = useAudioPlayer(SOUNDS[0].source, { keepAudioSessionActive: true });
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    player.loop = true;
    configureAudio(false).catch((error) => console.warn('Could not configure audio', error));
  }, [player]);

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

  const toggle = () => {
    if (status.playing) {
      player.pause();
    } else {
      play();
    }
  };

  const select = (sound: Sound) => {
    if (sound.id === current.id) {
      toggle();
      return;
    }
    setCurrent(sound);
    player.replace(sound.source);
    start(sound);
  };

  return { current, playing: status.playing, error: status.error, play, toggle, select };
}

export type SoundPlayer = ReturnType<typeof useSoundPlayer>;
