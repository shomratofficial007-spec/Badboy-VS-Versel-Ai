/**
 * Convert display text into provider-neutral speech text.
 *
 * Sentence terminators become line breaks (a non-spoken pause cue); inline
 * punctuation and symbols become spaces so adjacent words never concatenate.
 * Decimal/thousands separators between digits are retained as numeric notation.
 * Apostrophes inside words are removed without splitting the word, and periods
 * inside initialisms (U.S.A.) are dropped instead of becoming sentence pauses.
 */
const SENTENCE_END = /[.!?…؟۔।॥。！？‼⁉]/u;
const PAUSE = /[،,;:；：、，]/u;
const NUMERIC_SEPARATOR = /[.,٫٬'’]/u;
const APOSTROPHE = /['’‘‛]/u;

function isDigit(character: string): boolean {
  return /\p{N}/u.test(character);
}

function isLetter(character: string): boolean {
  return /\p{L}/u.test(character);
}

function isUppercaseLetter(character: string): boolean {
  return /\p{Lu}/u.test(character);
}

function isWordCharacter(character: string): boolean {
  return /[\p{L}\p{N}\p{M}]/u.test(character);
}

export function sanitizeSpeechText(input: string): string {
  if (!input) return '';

  const characters = Array.from(input);
  let output = '';

  for (let index = 0; index < characters.length; index += 1) {
    const character = characters[index];
    if (/\s/u.test(character)) {
      output += /[\n\r\u2028\u2029]/u.test(character) ? '\n' : ' ';
      continue;
    }

    if (!/[\p{P}\p{S}]/u.test(character)) {
      output += character;
      continue;
    }

    const previous = characters[index - 1] ?? '';
    const next = characters[index + 1] ?? '';

    if (NUMERIC_SEPARATOR.test(character) && isDigit(previous) && isDigit(next)) {
      output += character;
      continue;
    }

    if (APOSTROPHE.test(character) && isWordCharacter(previous) && isWordCharacter(next)) {
      continue;
    }

    if (character === '.') {
      if (isLetter(previous) && isLetter(next)) {
        // Keep initialisms such as U.S.A. as one word, but separate domain-style
        // words such as example.com so the engine does not read one long token.
        output += isUppercaseLetter(previous) && isUppercaseLetter(next) ? '' : ' ';
        continue;
      }
      // Initials such as "J. K." should not become sentence pauses.
      if (isUppercaseLetter(previous) && !isLetter(next) && !isDigit(next)) {
        continue;
      }
    }

    if (SENTENCE_END.test(character) || PAUSE.test(character)) {
      output += '\n';
      continue;
    }

    output += ' ';
  }

  return output
    .split('\n')
    .map((line) => line.replace(/\s+/gu, ' ').trim())
    .filter(Boolean)
    .join('\n');
}
