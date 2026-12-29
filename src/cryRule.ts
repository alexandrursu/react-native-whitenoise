// Chosen by scoring 40 crying clips and 102 other sounds: two windows in a row
// at 50% caught 39 of the 40 and gave one false alarm (a cat).
export const CRY_THRESHOLD = 0.5;
export const WINDOWS_NEEDED = 2;
export const COOLDOWN_MS = 30_000;

export type CryRuleState = { streak: number; lastCryAt: number | null };

export const initialCryRuleState: CryRuleState = { streak: 0, lastCryAt: null };

/** Folds one classifier result into the state and says whether to report a cry now. */
export function applyCryRule(state: CryRuleState, crying: number, now: number) {
  const streak = crying >= CRY_THRESHOLD ? state.streak + 1 : 0;
  const coolingDown = state.lastCryAt !== null && now - state.lastCryAt < COOLDOWN_MS;
  const detected = streak >= WINDOWS_NEEDED && !coolingDown;
  return { state: { streak, lastCryAt: detected ? now : state.lastCryAt }, detected };
}
