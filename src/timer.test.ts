import assert from 'node:assert/strict';
import { test } from 'node:test';

import { elapsedMs, fadeVolume, formatTime, newTimer, pauseTimer, startTimer } from './timer.ts';

test('time spent paused does not count', () => {
  let timer = startTimer(newTimer, 1_000);
  timer = pauseTimer(timer, 5_000);
  assert.equal(elapsedMs(timer, 60_000), 4_000);
  timer = startTimer(timer, 60_000);
  assert.equal(elapsedMs(timer, 61_000), 5_000);
});

test('starting twice keeps the first start time', () => {
  const timer = startTimer(startTimer(newTimer, 1_000), 3_000);
  assert.equal(elapsedMs(timer, 4_000), 3_000);
});

test('volume fades over the last ten seconds and stays in range', () => {
  assert.deepEqual([60_000, 10_000, 5_000, 0, -500].map(fadeVolume), [1, 1, 0.5, 0, 0]);
});

test('times are formatted and never negative', () => {
  assert.deepEqual(
    [180_000, 61_000, 9_000, 3_600_000, -5_000].map(formatTime),
    ['3:00', '1:01', '0:09', '1:00:00', '0:00'],
  );
});
