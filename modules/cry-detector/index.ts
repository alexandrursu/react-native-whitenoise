import { type NativeModule, requireOptionalNativeModule } from 'expo';

export type CryResult = {
  /** Confidence from 0 to 1 that the last 1.5 seconds contain a baby crying. */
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

/** `null` on platforms without a detector (currently everything except iOS). */
export default requireOptionalNativeModule<CryDetectorModule>('CryDetector');
