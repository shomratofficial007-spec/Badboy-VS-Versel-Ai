import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dismissKeyboardOnBack } from './keyboardBehavior';

test('Android Back dismisses the keyboard first and does not consume Back when hidden', () => {
  let dismissCount = 0;
  assert.equal(dismissKeyboardOnBack(true, () => { dismissCount += 1; }), true);
  assert.equal(dismissCount, 1);
  assert.equal(dismissKeyboardOnBack(false, () => { dismissCount += 1; }), false);
  assert.equal(dismissCount, 1);
});
