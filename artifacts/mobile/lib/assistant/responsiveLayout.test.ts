import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getResponsiveContentWidth, getResponsiveScale, shouldUseCompactLayout } from './responsiveLayout';

test('responsive visual scale stays bounded across small phones and tablets', () => {
  assert.ok(Math.abs(getResponsiveScale(320) - 0.82) < 0.001);
  assert.equal(getResponsiveScale(390), 1);
  assert.equal(getResponsiveScale(900), 1.16);
  assert.equal(getResponsiveScale(Number.NaN), 1);
});

test('compact layout accounts for narrow widths and large accessibility text', () => {
  assert.equal(shouldUseCompactLayout(360), true);
  assert.equal(shouldUseCompactLayout(420, 1.4), true);
  assert.equal(shouldUseCompactLayout(420, 1), false);
});

test('responsive content width keeps narrow layouts padded and large layouts bounded', () => {
  assert.equal(getResponsiveContentWidth(320, 16), 288);
  assert.equal(getResponsiveContentWidth(1280, 16), 960);
});
