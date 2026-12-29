import { type NativeModule, requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

/**
 * Each platform uses its own sound model, and their scores are not comparable.
 * Chosen by scoring 40 crying clips and 102 other sounds, with two results in a row needed:
 * both caught 39 cries. False alarms: 1 on iOS (a cat), 3 on Android (a cat, creaking doors).
 */
export const CRY_THRESHOLD = Platform.OS === 'android' ? 0.1 : 0.5;

export type CryResult = {
  /** Confidence from 0 to 1 that the last second or so contains crying. */
  crying: number;
  topLabel: string;
  topConfidence: number;
};

type CryDetectorEvents = {
  onResult: (result: CryResult) => void;
  onError: (error: { message: string }) => void;
};

declare class CryDetectorModule extends NativeModule<CryDetectorEvents> {
  startAsync(): Promise<void>;
  stopAsync(): Promise<void>;
}

/** `null` on platforms without a detector (such as the web). */
export default requireOptionalNativeModule<CryDetectorModule>('CryDetector');
