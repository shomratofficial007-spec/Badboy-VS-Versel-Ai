/**
 * Live device date/time context for on-device (Tarmac/Local OmniRoute) chat.
 *
 * The cloud Worker injects its own authoritative Asia/Dhaka clock. On-device
 * models never reach that prompt, so this helper gives them the same English
 * and Bangla month/time facts. It uses the device's local calendar fields
 * deliberately: an on-device assistant should follow the user's phone clock.
 */

const DAY_MS = 86_400_000;

const ENGLISH_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const ENGLISH_WEEKDAYS = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
] as const;

const BANGLA_GREGORIAN_MONTHS = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
] as const;

const BANGLA_WEEKDAYS = [
  'রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার',
] as const;

const BANGLA_CALENDAR_MONTHS = [
  { bn: 'বৈশাখ', en: 'Boishakh' },
  { bn: 'জ্যৈষ্ঠ', en: 'Joishtho' },
  { bn: 'আষাঢ়', en: 'Ashar' },
  { bn: 'শ্রাবণ', en: 'Srabon' },
  { bn: 'ভাদ্র', en: 'Bhadro' },
  { bn: 'আশ্বিন', en: 'Ashwin' },
  { bn: 'কার্তিক', en: 'Kartik' },
  { bn: 'অগ্রহায়ণ', en: 'Ogrohayon' },
  { bn: 'পৌষ', en: 'Poush' },
  { bn: 'মাঘ', en: 'Magh' },
  { bn: 'ফাল্গুন', en: 'Falgun' },
  { bn: 'চৈত্র', en: 'Choitro' },
] as const;

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export interface LocalTemporalContext {
  isoLocal: string;
  unixMs: number;
  timeZone: string;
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

interface CalendarParts {
  year: number;
  month: number;
  day: number;
}

function toBengaliDigits(value: number | string): string {
  return String(value).replace(/[0-9]/g, (digit) => BANGLA_DIGITS[Number(digit)]);
}

function localParts(now: Date): CalendarParts {
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

/**
 * Bangladesh revised Bengali calendar. A Bengali year Y starts on 14 April
 * (Y + 593) and ends on 13 April; month starts are fixed by that revision.
 */
function bengaliMonthStart(bengaliYear: number, monthIndex: number): number {
  const gregorianYear = bengaliYear + 593;
  const starts: ReadonlyArray<readonly [number, number, number]> = [
    [gregorianYear, 3, 14],
    [gregorianYear, 4, 15],
    [gregorianYear, 5, 15],
    [gregorianYear, 6, 16],
    [gregorianYear, 7, 16],
    [gregorianYear, 8, 16],
    [gregorianYear, 9, 16],
    [gregorianYear, 10, 15],
    [gregorianYear, 11, 15],
    [gregorianYear + 1, 0, 15],
    [gregorianYear + 1, 1, 14],
    [gregorianYear + 1, 2, 15],
  ];
  const [year, month, day] = starts[monthIndex];
  return new Date(year, month, day).getTime();
}

function bengaliCalendarDate(parts: CalendarParts) {
  const bengaliYear = parts.month > 4 || (parts.month === 4 && parts.day >= 14)
    ? parts.year - 593
    : parts.year - 594;
  const current = new Date(parts.year, parts.month - 1, parts.day).getTime();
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

function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'local';
  } catch {
    return 'local';
  }
}

export function buildLocalTemporalContext(now: Date = new Date()): LocalTemporalContext {
  const parts = localParts(now);
  const weekday = now.getDay();
  const bengali = bengaliCalendarDate(parts);
  const hour12 = now.getHours() % 12 === 0 ? 12 : now.getHours() % 12;
  const suffix = now.getHours() < 12 ? 'AM' : 'PM';
  const minute = String(now.getMinutes()).padStart(2, '0');
  const englishMonth = ENGLISH_MONTHS[parts.month - 1];
  const banglaGregorianMonth = BANGLA_GREGORIAN_MONTHS[parts.month - 1];

  return {
    isoLocal: now.toISOString(),
    unixMs: now.getTime(),
    timeZone: deviceTimeZone(),
    englishDate: `${ENGLISH_WEEKDAYS[weekday]}, ${parts.day} ${englishMonth} ${parts.year}`,
    englishTime: `${hour12}:${minute} ${suffix}`,
    banglaDate: `${BANGLA_WEEKDAYS[weekday]}, ${toBengaliDigits(parts.day)} ${banglaGregorianMonth}, ${toBengaliDigits(parts.year)}`,
    banglaTime: `${toBengaliDigits(hour12)}:${toBengaliDigits(minute)} ${suffix}`,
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

export function formatLocalTemporalContextForPrompt(context: LocalTemporalContext = buildLocalTemporalContext()): string {
  return [
    `Live device clock (authoritative, ${context.timeZone}): ${context.englishDate}, ${context.englishTime} (${context.banglaDate}, ${context.banglaTime}).`,
    `English month: ${context.englishMonth}.`,
    `Bangla month (Gregorian): ${context.banglaGregorianMonth}.`,
    `Bangla calendar: ${context.bengaliCalendarMonthEnglish} (${context.bengaliCalendarMonth}) ${context.bengaliCalendarDateEnglish} / ${context.bengaliCalendarDate}.`,
    'Use this live value for every current date, time, weekday, month, or year question instead of guessing.',
  ].join(' ');
}
