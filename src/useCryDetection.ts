import { requestRecordingPermissionsAsync } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';

import CryDetector, { CRY_THRESHOLD, type CryResult } from '../modules/cry-detector';
import { applyCryRule, initialCryRuleState } from './cryRule';
import { configureAudio } from './useSoundPlayer';

export function useCryDetection(onCry: () => void) {
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<CryResult | null>(null);
  const [windows, setWindows] = useState(0);
  const [longestGapMs, setLongestGapMs] = useState(0);
  const [cries, setCries] = useState<Date[]>([]);
  const [error, setError] = useState<string | null>(null);

  const rule = useRef(initialCryRuleState);
  const lastResultAt = useRef<number | null>(null);
  const onCryRef = useRef(onCry);
  useEffect(() => {
    onCryRef.current = onCry;
  });

  useEffect(() => {
    if (!CryDetector) return;
    const results = CryDetector.addListener('onResult', (next) => {
      const now = Date.now();
      const previous = lastResultAt.current;
      lastResultAt.current = now;
      if (previous !== null) setLongestGapMs((gap) => Math.max(gap, now - previous));
      setResult(next);
      setWindows((count) => count + 1);

      const { state, detected } = applyCryRule(
        rule.current,
        next.crying >= CRY_THRESHOLD,
        now,
      );
      rule.current = state;
      if (detected) {
        setCries((all) => [new Date(now), ...all]);
        onCryRef.current();
      }
    });
    const errors = CryDetector.addListener('onError', ({ message }) => {
      setError(message);
      setListening(false);
    });
    return () => {
      results.remove();
      errors.remove();
    };
  }, []);

  /** Resolves to whether listening started. */
  const start = async () => {
    if (!CryDetector) {
      setError('Cry detection is not available on this device yet.');
      return false;
    }
    setError(null);
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setError('Allow microphone access in Settings to use cry detection.');
        return false;
      }
      rule.current = initialCryRuleState;
      lastResultAt.current = null;
      setResult(null);
      setWindows(0);
      setLongestGapMs(0);
      setCries([]);
      await configureAudio(true);
      await CryDetector.startAsync();
      setListening(true);
      return true;
    } catch (cause) {
      await configureAudio(false).catch(() => {});
      setError(cause instanceof Error ? cause.message : String(cause));
      return false;
    }
  };

  const stop = async () => {
    setListening(false);
    try {
      await CryDetector?.stopAsync();
      await configureAudio(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  };

  return {
    available: CryDetector !== null,
    listening,
    result,
    windows,
    longestGapMs,
    cries,
    error,
    start,
    stop,
  };
}

export type CryDetection = ReturnType<typeof useCryDetection>;
