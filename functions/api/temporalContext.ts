/**
 * Authoritative live temporal context for chat prompts and the
 * `current_datetime` agent tool.
 *
 * The model must never guess the current date, time, Gregorian month, or
 * Bengali month. This module builds a compact, deterministic snapshot at
 * request time. Gregorian dates use Asia/Dhaka because the assistant is a
 * Bangla-first personal assistant; UTC is included alongside it.
 */

const TIME_ZONE = "Asia/Dhaka";
const DAY_MS = 86_400_000;

const ENGLISH_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
] as const;

const ENGLISH_WEEKDAYS = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
] as const;

const BANGLA_GREGORIAN_MONTHS = [
  "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
  "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
] as const;

const BANGLA_WEEKDAYS = [
  "রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার",
] as const;

const BANGLA_CALENDAR_MONTHS = [
  { bn: "বৈশাখ", en: "Boishakh" },
  { bn: "জ্যৈষ্ঠ", en: "Joishtho" },
  { bn: "আষাঢ়", en: "Ashar" },
  { bn: "শ্রাবণ", en: "Srabon" },
  { bn: "ভাদ্র", en: "Bhadro" },
  { bn: "আশ্বিন", en: "Ashwin" },
  { bn: "কার্তিক", en: "Kartik" },
  { bn: "অগ্রহায়ণ", en: "Ogrohayon" },
  { bn: "পৌষ", en: "Poush" },
  { bn: "মাঘ", en: "Magh" },
  { bn: "ফাল্গুন", en: "Falgun" },
  { bn: "চৈত্র", en: "Choitro" },
] as const;

const BANGLA_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"] as const;

export interface BengaliCalendarDate {
  year: number;
  monthIndex: number;
  month: string;
  monthEnglish: string;
  day: number;
}

export interface TemporalContext {
  /** ISO 8601 instant in UTC. */
  isoUtc: string;
  /** Unix epoch milliseconds, useful for elapsed-time reasoning. */
  unixMs: number;
  timeZone: string;
  utcOffset: string;
  englishDate: string;
  englishTime: string;
  banglaDate: string;
  banglaTime: string;
  englishMonth: string;
  banglaGregorianMonth: string;
  bengaliCalendarMonth: string;
  bengaliCalendarMonthEnglish: string;
  bengaliCalendarDate: string;
  bengaliCalendarDateEnglish: string;
  bengaliYear: number;
  englishWeekday: string;
  banglaWeekday: string;
}

interface ZonedDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function toBengaliDigits(value: number | string): string {
  return String(value).replace(/[0-9]/g, (digit) => BANGLA_DIGITS[Number(digit)]);
}

function zonedDateParts(now: Date, timeZone: string): ZonedDateParts {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") values[part.type] = part.value;
  }
  // Some runtimes report midnight as hour 24 when hour12 is false.
  const hour = Number(values.hour) % 24;
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour,
    minute: Number(values.minute),
    second: Number(values.second),
  };
}

function timeZoneOffset(now: Date, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      timeZoneName: "shortOffset",
    }).formatToParts(now);
    return parts.find((part) => part.type === "timeZoneName")?.value ?? "GMT+6";
  } catch {
    // Older runtimes can lack `shortOffset`; Asia/Dhaka has no DST.
    return "GMT+6";
  }
}

/**
 * Bengali calendar month start in the Bangladesh revised calendar.
 * A Bengali year Y starts on 14 April (Y + 593) and runs through 13 April.
 */
function bengaliMonthStart(bengaliYear: number, monthIndex: number): number {
  const gregorianYear = bengaliYear + 593;
  const starts: ReadonlyArray<readonly [number, number, number]> = [
    [gregorianYear, 3, 14], // Boishakh
    [gregorianYear, 4, 15], // Joishtho
    [gregorianYear, 5, 15], // Ashar
    [gregorianYear, 6, 16], // Srabon
    [gregorianYear, 7, 16], // Bhadro
    [gregorianYear, 8, 16], // Ashwin
    [gregorianYear, 9, 16], // Kartik
    [gregorianYear, 10, 15], // Ogrohayon
    [gregorianYear, 11, 15], // Poush
    [gregorianYear + 1, 0, 15], // Magh
    [gregorianYear + 1, 1, 14], // Falgun
    [gregorianYear + 1, 2, 15], // Choitro
  ];
  const [year, month, day] = starts[monthIndex];
  return Date.UTC(year, month, day);
}

function bengaliCalendarDateFromParts(parts: Pick<ZonedDateParts, "year" | "month" | "day">): BengaliCalendarDate {
  const { year, month, day } = parts;
  const bengaliYear = month > 4 || (month === 4 && day >= 14) ? year - 593 : year - 594;
  const current = Date.UTC(year, month - 1, day);
  let monthIndex = 0;
  for (let index = 0; index < 12; index += 1) {
    if (bengaliMonthStart(bengaliYear, index) <= current) monthIndex = index;
  }
  const start = bengaliMonthStart(bengaliYear, monthIndex);
  return {
    year: bengaliYear,
    monthIndex,
    month: BANGLA_CALENDAR_MONTHS[monthIndex].bn,
    monthEnglish: BANGLA_CALENDAR_MONTHS[monthIndex].en,
    day: Math.floor((current - start) / DAY_MS) + 1,
  };
}

export function getBengaliCalendarDate(now: Date = new Date(), timeZone = TIME_ZONE): BengaliCalendarDate {
  return bengaliCalendarDateFromParts(zonedDateParts(now, timeZone));
}

export function buildTemporalContext(now: Date = new Date()): TemporalContext {
  const parts = zonedDateParts(now, TIME_ZONE);
  const weekday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay();
  const bengali = bengaliCalendarDateFromParts(parts);
  const hour12 = parts.hour % 12 === 0 ? 12 : parts.hour % 12;
  const suffix = parts.hour < 12 ? "AM" : "PM";
  const minute = String(parts.minute).padStart(2, "0");
  const englishMonth = ENGLISH_MONTHS[parts.month - 1];
  const banglaGregorianMonth = BANGLA_GREGORIAN_MONTHS[parts.month - 1];
  const englishDate = `${ENGLISH_WEEKDAYS[weekday]}, ${parts.day} ${englishMonth} ${parts.year}`;
  const banglaDate = `${BANGLA_WEEKDAYS[weekday]}, ${toBengaliDigits(parts.day)} ${banglaGregorianMonth}, ${toBengaliDigits(parts.year)}`;
  const englishTime = `${hour12}:${minute} ${suffix}`;
  const banglaTime = `${toBengaliDigits(hour12)}:${toBengaliDigits(minute)} ${suffix}`;

  return {
    isoUtc: now.toISOString(),
    unixMs: now.getTime(),
    timeZone: TIME_ZONE,
    utcOffset: timeZoneOffset(now, TIME_ZONE),
    englishDate,
    englishTime,
    banglaDate,
    banglaTime,
    englishMonth,
    banglaGregorianMonth,
    bengaliCalendarMonth: bengali.month,
    bengaliCalendarMonthEnglish: bengali.monthEnglish,
    bengaliCalendarDate: `${toBengaliDigits(bengali.day)} ${bengali.month} ${toBengaliDigits(bengali.year)}`,
    bengaliCalendarDateEnglish: `${bengali.day} ${bengali.monthEnglish} ${bengali.year}`,
    bengaliYear: bengali.year,
    englishWeekday: ENGLISH_WEEKDAYS[weekday],
    banglaWeekday: BANGLA_WEEKDAYS[weekday],
  };
}

/**
 * One-line prompt block. It is deliberately explicit that this snapshot is
 * authoritative so the model does not substitute a training-data date.
 */
export function formatTemporalContextForPrompt(context: TemporalContext = buildTemporalContext()): string {
  return [
    `Live clock (authoritative, ${context.timeZone}, ${context.utcOffset}): ${context.englishDate}, ${context.englishTime} (${context.banglaDate}, ${context.banglaTime}).`,
    `ISO UTC: ${context.isoUtc}.`,
    `English month: ${context.englishMonth}.`,
    `Bangla month (Gregorian): ${context.banglaGregorianMonth}.`,
    `Bangla calendar: ${context.bengaliCalendarMonthEnglish} (${context.bengaliCalendarMonth}) ${context.bengaliCalendarDateEnglish} / ${context.bengaliCalendarDate}.`,
    "Use this live value for every current date, time, weekday, month, or year question instead of guessing.",
  ].join(" ");
}
