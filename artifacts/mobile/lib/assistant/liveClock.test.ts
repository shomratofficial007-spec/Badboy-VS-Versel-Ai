import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildDeviceClock, formatDeviceClockForPrompt } from './liveClock';

test('builds a live device clock with English and Bangla month names', () => {
  const clock = buildDeviceClock(new Date(2026, 11, 3, 18, 0, 0));
  assert.equal(clock.englishDate, 'Thursday, 3 December 2026');
  assert.equal(clock.englishTime, '6:00 PM');
  assert.equal(clock.englishMonth, 'December');
  assert.equal(clock.banglaDate, 'বৃহস্পতিবার, ৩ ডিসেম্বর, ২০২৬');
  assert.equal(clock.banglaTime, '৬:০০ PM');
  assert.equal(clock.banglaGregorianMonth, 'ডিসেম্বর');
});

test('handles midnight and noon without a 0 or 24 hour label', () => {
  const midnight = buildDeviceClock(new Date(2026, 0, 1, 0, 5, 0));
  const noon = buildDeviceClock(new Date(2026, 0, 1, 12, 5, 0));
  assert.equal(midnight.englishTime, '12:05 AM');
  assert.equal(noon.englishTime, '12:05 PM');
});

test('the prompt block tells an on-device model not to guess the date', () => {
  const prompt = formatDeviceClockForPrompt(buildDeviceClock(new Date(2026, 11, 3, 18, 0, 0)));
  assert.match(prompt, /Live device clock/);
  assert.match(prompt, /English month: December/);
  assert.match(prompt, /Bangla month: ডিসেম্বর/);
  assert.match(prompt, /instead of guessing/);
});
