import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildLocalTemporalContext,
  formatLocalTemporalContextForPrompt,
} from './temporalContext';

test('builds a live device clock with English and Bangla month names', () => {
  const context = buildLocalTemporalContext(new Date(2026, 11, 3, 18, 0, 0));
  assert.equal(context.englishDate, 'Thursday, 3 December 2026');
  assert.equal(context.englishTime, '6:00 PM');
  assert.equal(context.englishMonth, 'December');
  assert.equal(context.banglaGregorianMonth, 'ডিসেম্বর');
  assert.equal(context.banglaDate, 'বৃহস্পতিবার, ৩ ডিসেম্বর, ২০২৬');
  assert.equal(context.banglaTime, '৬:০০ PM');
});

test('converts the local date into the Bangladesh revised Bengali calendar', () => {
  const context = buildLocalTemporalContext(new Date(2026, 11, 3, 18, 0, 0));
  assert.equal(context.bengaliCalendarMonth, 'অগ্রহায়ণ');
  assert.equal(context.bengaliCalendarMonthEnglish, 'Ogrohayon');
  assert.equal(context.bengaliCalendarDate, '১৯ অগ্রহায়ণ ১৪৩৩');
  assert.equal(context.bengaliCalendarDateEnglish, '19 Ogrohayon 1433');
  assert.equal(context.bengaliYear, 1433);
});

test('crosses the Bengali year boundary on 14 April', () => {
  const before = buildLocalTemporalContext(new Date(2026, 3, 13, 9, 0, 0));
  const after = buildLocalTemporalContext(new Date(2026, 3, 14, 9, 0, 0));
  assert.equal(before.bengaliYear, 1432);
  assert.equal(before.bengaliCalendarMonth, 'চৈত্র');
  assert.equal(after.bengaliYear, 1433);
  assert.equal(after.bengaliCalendarMonth, 'বৈশাখ');
});

test('the prompt block tells an on-device model not to guess', () => {
  const prompt = formatLocalTemporalContextForPrompt(buildLocalTemporalContext(new Date(2026, 11, 3, 18, 0, 0)));
  assert.match(prompt, /Live device clock/);
  assert.match(prompt, /English month: December/);
  assert.match(prompt, /Bangla month \(Gregorian\): ডিসেম্বর/);
  assert.match(prompt, /instead of guessing/);
});
