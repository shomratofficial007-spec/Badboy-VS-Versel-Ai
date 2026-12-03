import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildTemporalContext,
  formatTemporalContextForPrompt,
  getBengaliCalendarDate,
} from "./temporalContext.ts";

test("builds an authoritative Asia/Dhaka clock with English and Bangla months", () => {
  const context = buildTemporalContext(new Date("2026-12-03T12:00:00.000Z"));
  assert.equal(context.timeZone, "Asia/Dhaka");
  assert.equal(context.utcOffset, "GMT+6");
  assert.equal(context.englishDate, "Thursday, 3 December 2026");
  assert.equal(context.englishTime, "6:00 PM");
  assert.equal(context.englishMonth, "December");
  assert.equal(context.banglaGregorianMonth, "ডিসেম্বর");
  assert.equal(context.bengaliCalendarMonth, "অগ্রহায়ণ");
  assert.equal(context.bengaliCalendarMonthEnglish, "Ogrohayon");
  assert.equal(context.bengaliCalendarDate, "১৯ অগ্রহায়ণ ১৪৩৩");
  assert.equal(context.bengaliCalendarDateEnglish, "19 Ogrohayon 1433");
  assert.equal(context.bengaliYear, 1433);
});

test("crosses the Bengali year boundary on 14 April", () => {
  const before = getBengaliCalendarDate(new Date("2026-04-13T00:00:00.000Z"));
  const after = getBengaliCalendarDate(new Date("2026-04-14T00:00:00.000Z"));
  assert.deepEqual(
    { year: before.year, month: before.month, day: before.day },
    { year: 1432, month: "চৈত্র", day: 30 },
  );
  assert.deepEqual(
    { year: after.year, month: after.month, day: after.day },
    { year: 1433, month: "বৈশাখ", day: 1 },
  );
});

test("handles the early-January Poush window", () => {
  const context = buildTemporalContext(new Date("2026-01-01T00:00:00.000Z"));
  assert.equal(context.englishDate, "Thursday, 1 January 2026");
  assert.equal(context.banglaGregorianMonth, "জানুয়ারি");
  assert.equal(context.bengaliCalendarMonth, "পৌষ");
  assert.equal(context.bengaliCalendarDateEnglish, "18 Poush 1432");
});

test("the prompt block names the live clock and both month systems", () => {
  const prompt = formatTemporalContextForPrompt(buildTemporalContext(new Date("2026-12-03T12:00:00.000Z")));
  assert.match(prompt, /Live clock \(authoritative, Asia\/Dhaka, GMT\+6\)/);
  assert.match(prompt, /English month: December/);
  assert.match(prompt, /Bangla month \(Gregorian\): ডিসেম্বর/);
  assert.match(prompt, /Bangla calendar: Ogrohayon \(অগ্রহায়ণ\)/);
});
