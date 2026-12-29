export const WINDOWS_NEEDED = 2;
export const COOLDOWN_MS = 30_000;

export type CryRuleState = { streak: number; lastCryAt: number | null };

export const initialCryRuleState: CryRuleState = { streak: 0, lastCryAt: null };

/** Folds one result into the state and says whether to report a cry now. */
export function applyCryRule(state: CryRuleState, isCrying: boolean, now: number) {
  const streak = isCrying ? state.streak + 1 : 0;
  const coolingDown = state.lastCryAt !== null && now - state.lastCryAt < COOLDOWN_MS;
  const detected = streak >= WINDOWS_NEEDED && !coolingDown;
  return { state: { streak, lastCryAt: detected ? now : state.lastCryAt }, detected };
}
