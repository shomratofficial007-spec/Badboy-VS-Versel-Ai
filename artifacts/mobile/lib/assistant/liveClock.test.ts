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
  assert.equal(clock.bengaliCalendarMonth, 'অগ্রহায়ণ');
  assert.equal(clock.bengaliCalendarMonthEnglish, 'Ogrohayon');
  assert.equal(clock.bengaliCalendarDate, '১৯ অগ্রহায়ণ ১৪৩৩');
  assert.equal(clock.bengaliCalendarDateEnglish, '19 Ogrohayon 1433');
  assert.equal(clock.bengaliYear, 1433);
  assert.match(clock.isoUtc, /^2026-12-03T/);
});

test('crosses the Bengali year boundary on 14 April and handles Poush', () => {
  const before = buildDeviceClock(new Date(2026, 3, 13, 12, 0, 0));
  const after = buildDeviceClock(new Date(2026, 3, 14, 12, 0, 0));
  const poush = buildDeviceClock(new Date(2026, 0, 1, 12, 0, 0));
  assert.deepEqual(
    { year: before.bengaliYear, month: before.bengaliCalendarMonthEnglish, day: before.bengaliCalendarDateEnglish },
    { year: 1432, month: 'Choitro', day: '30 Choitro 1432' },
  );
  assert.deepEqual(
    { year: after.bengaliYear, month: after.bengaliCalendarMonthEnglish, day: after.bengaliCalendarDateEnglish },
    { year: 1433, month: 'Boishakh', day: '1 Boishakh 1433' },
  );
  assert.equal(poush.bengaliCalendarDateEnglish, '18 Poush 1432');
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
  assert.match(prompt, /Bangla month \(Gregorian\): ডিসেম্বর/);
  assert.match(prompt, /Bangla calendar: Ogrohayon \(অগ্রহায়ণ\) 19 Ogrohayon 1433/);
  assert.match(prompt, /instead of guessing/);
});
