/** Counts only the time spent playing. Uses clock times, so it stays right in the background. */
export type Timer = { elapsedMs: number; runningSince: number | null };

export const newTimer: Timer = { elapsedMs: 0, runningSince: null };
export const FADE_MS = 10_000;

export const elapsedMs = (timer: Timer, now: number) =>
  timer.elapsedMs + (timer.runningSince === null ? 0 : now - timer.runningSince);

export const startTimer = (timer: Timer, now: number): Timer =>
  timer.runningSince === null ? { ...timer, runningSince: now } : timer;

export const pauseTimer = (timer: Timer, now: number): Timer => ({
  elapsedMs: elapsedMs(timer, now),
  runningSince: null,
});

/** Volume from 1 down to 0 over the last seconds before the sound stops. */
export const fadeVolume = (remainingMs: number) => Math.min(1, Math.max(0, remainingMs / FADE_MS));

export function formatTime(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const seconds = String(total % 60).padStart(2, '0');
  const minutes = Math.floor(total / 60) % 60;
  const hours = Math.floor(total / 3600);
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`;
}
