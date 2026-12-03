/**
 * Compact live clock for on-device chat (Tarmac / Local OmniRoute).
 *
 * Cloud chat receives the full Asia/Dhaka temporal engine from the Worker.
 * On-device models never see that prompt, so they get a small, dependency-free
 * snapshot built from the device clock. It deliberately avoids locale data
 * because Hermes ICU support varies between Android builds.
 */

const ENGLISH_MONTHS = 'January February March April May June July August September October November December'.split(' ');
const ENGLISH_WEEKDAYS = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
const BANGLA_MONTHS = 'জানুয়ারি ফেব্রুয়ারি মার্চ এপ্রিল মে জুন জুলাই আগস্ট সেপ্টেম্বর অক্টোবর নভেম্বর ডিসেম্বর'.split(' ');
const BANGLA_WEEKDAYS = 'রবিবার সোমবার মঙ্গলবার বুধবার বৃহস্পতিবার শুক্রবার শনিবার'.split(' ');
const BANGLA_DIGITS = '০১২৩৪৫৬৭৮৯';

export interface DeviceClock {
  isoLocal: string;
  unixMs: number;
  timeZone: string;
  englishDate: string;
  englishTime: string;
  englishMonth: string;
  banglaDate: string;
  banglaTime: string;
  banglaGregorianMonth: string;
  englishWeekday: string;
  banglaWeekday: string;
}

function banglaNumber(value: number | string): string {
  return String(value).split('').map((digit) => BANGLA_DIGITS[Number(digit)] ?? digit).join('');
}

function clockTime(hour24: number, minute: number): string {
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${hour24 < 12 ? 'AM' : 'PM'}`;
}

export function buildDeviceClock(now: Date = new Date()): DeviceClock {
  const monthIndex = now.getMonth();
  const weekdayIndex = now.getDay();
  const day = now.getDate();
  const year = now.getFullYear();
  const time = clockTime(now.getHours(), now.getMinutes());
  const hour12 = now.getHours() % 12 === 0 ? 12 : now.getHours() % 12;
  const suffix = now.getHours() < 12 ? 'AM' : 'PM';
  let timeZone = 'local';
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'local';
  } catch {
    // Keep the generic label when the runtime has no Intl time-zone data.
  }

  return {
    isoLocal: now.toISOString(),
    unixMs: now.getTime(),
    timeZone,
    englishDate: `${ENGLISH_WEEKDAYS[weekdayIndex]}, ${day} ${ENGLISH_MONTHS[monthIndex]} ${year}`,
    englishTime: time,
    englishMonth: ENGLISH_MONTHS[monthIndex],
    banglaDate: `${BANGLA_WEEKDAYS[weekdayIndex]}, ${banglaNumber(day)} ${BANGLA_MONTHS[monthIndex]}, ${banglaNumber(year)}`,
    banglaTime: `${banglaNumber(hour12)}:${banglaNumber(String(now.getMinutes()).padStart(2, '0'))} ${suffix}`,
    banglaGregorianMonth: BANGLA_MONTHS[monthIndex],
    englishWeekday: ENGLISH_WEEKDAYS[weekdayIndex],
    banglaWeekday: BANGLA_WEEKDAYS[weekdayIndex],
  };
}

export function formatDeviceClockForPrompt(clock: DeviceClock = buildDeviceClock()): string {
  return [
    `Live device clock (authoritative, ${clock.timeZone}): ${clock.englishDate}, ${clock.englishTime} (${clock.banglaDate}, ${clock.banglaTime}).`,
    `English month: ${clock.englishMonth}. Bangla month: ${clock.banglaGregorianMonth}.`,
    'Use this live value for every current date, time, weekday, month, or year question instead of guessing.',
  ].join(' ');
}
