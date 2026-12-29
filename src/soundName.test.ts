import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MAX_NAME_LENGTH, soundNameFromFile } from './soundName.ts';

test('file names become readable names', () => {
  assert.equal(soundNameFromFile('summer_rain-2.mp3'), 'summer rain 2');
  assert.equal(soundNameFromFile('Ploaie de vară.v2.m4a'), 'Ploaie de vară.v2');
  assert.equal(soundNameFromFile('no extension'), 'no extension');
});

test('empty names get a default and long names are cut', () => {
  assert.equal(soundNameFromFile('___.wav'), 'My sound');
  assert.equal(soundNameFromFile(`${'a'.repeat(90)}.wav`).length, MAX_NAME_LENGTH);
});
