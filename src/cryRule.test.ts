import assert from 'node:assert/strict';
import { test } from 'node:test';

import { applyCryRule, COOLDOWN_MS, initialCryRuleState } from './cryRule.ts';

function run(steps: [isCrying: boolean, now: number][]) {
  let state = initialCryRuleState;
  return steps.map(([isCrying, now]) => {
    const next = applyCryRule(state, isCrying, now);
    state = next.state;
    return next.detected;
  });
}

test('one crying window is not enough', () => {
  assert.deepEqual(run([[true, 0], [false, 750], [true, 1500]]), [false, false, false]);
});

test('two windows in a row are reported once', () => {
  assert.deepEqual(run([[true, 0], [true, 750], [true, 1500]]), [false, true, false]);
});

test('crying that continues is reported again after the cooldown', () => {
  assert.deepEqual(
    run([[true, 0], [true, 750], [true, 750 + COOLDOWN_MS - 1], [true, 750 + COOLDOWN_MS]]),
    [false, true, false, true],
  );
});
