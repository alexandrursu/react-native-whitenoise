import { type NativeModule, requireOptionalNativeModule } from 'expo';

declare class SoundLoopModule extends NativeModule {
  /**
   * Writes a WAV file that repeats without a gap, at about the volume of the built-in sounds.
   * Resolves to false, writing nothing, when the sound is longer than 10 minutes.
   * Rejects with code ERR_LOOP_UNREADABLE, ERR_LOOP_TOO_SHORT or ERR_LOOP_SILENT.
   */
  makeLoopAsync(inputUri: string, outputUri: string): Promise<boolean>;
}

/** `null` on platforms without a loop maker (currently everything except iOS). */
export default requireOptionalNativeModule<SoundLoopModule>('SoundLoop');
