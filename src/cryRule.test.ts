import assert from 'node:assert/strict';
import { test } from 'node:test';

import { applyCryRule, COOLDOWN_MS, initialCryRuleState } from './cryRule.ts';

function run(steps: [crying: number, now: number][]) {
  let state = initialCryRuleState;
  return steps.map(([crying, now]) => {
    const next = applyCryRule(state, crying, now);
    state = next.state;
    return next.detected;
  });
}

test('one loud window is not enough', () => {
  assert.deepEqual(run([[0.9, 0], [0.1, 750], [0.9, 1500]]), [false, false, false]);
});

test('two windows in a row are reported once', () => {
  assert.deepEqual(run([[0.5, 0], [0.5, 750], [0.9, 1500]]), [false, true, false]);
});

test('crying that continues is reported again after the cooldown', () => {
  assert.deepEqual(
    run([[0.9, 0], [0.9, 750], [0.9, 750 + COOLDOWN_MS - 1], [0.9, 750 + COOLDOWN_MS]]),
    [false, true, false, true],
  );
});
