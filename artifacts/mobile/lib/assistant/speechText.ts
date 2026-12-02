/**
 * Convert display text into provider-neutral speech text.
 *
 * Sentence terminators become line breaks (a non-spoken pause cue); inline
 * punctuation and symbols become spaces so adjacent words never concatenate.
 * A decimal point between digits is retained as numeric notation for TTS.
 */
export function sanitizeSpeechText(input: string): string {
  if (!input) return '';

  const characters = Array.from(input);
  let output = '';

  for (let index = 0; index < characters.length; index += 1) {
    const character = characters[index];
    if (/\\s/u.test(character)) {
      output += character === '\\n' || character === '\\r' ? '\\n' : ' ';
      continue;
    }

    if (!/[\\p{P}\\p{S}]/u.test(character)) {
      output += character;
      continue;
    }

    const previous = characters[index - 1] ?? '';
    const next = characters[index + 1] ?? '';
    if (character === '.' && /\\p{N}/u.test(previous) && /\\p{N}/u.test(next)) {
      output += character;
    } else if (/[.!?。！？।]/u.test(character)) {
      output += '\\n';
    } else {
      output += ' ';
    }
  }

  return output
    .split('\\n')
    .map((line) => line.replace(/\\s+/gu, ' ').trim())
    .filter(Boolean)
    .join('\\n');
}
