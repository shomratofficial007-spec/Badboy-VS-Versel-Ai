import { pathToFileURL } from "node:url";

export interface WordErrorRateResult {
  referenceWordCount: number;
  hypothesisWordCount: number;
  substitutions: number;
  deletions: number;
  insertions: number;
  errors: number;
  /** Error ratio (not percentage); null when the reference has no words. */
  wordErrorRate: number | null;
}

const MAX_TRANSCRIPT_WORDS = 2_000;

function tokenizeTranscript(value: string): string[] {
  const normalized = value
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();

  return normalized ? normalized.split(/\s+/u) : [];
}

/**
 * Calculate word error rate with a deterministic Levenshtein alignment.
 * Unicode letters, combining marks, and numbers are retained; punctuation
 * and repeated whitespace are treated as token separators.
 */
export function calculateWordErrorRate(
  reference: string,
  hypothesis: string,
): WordErrorRateResult {
  const referenceWords = tokenizeTranscript(reference);
  const hypothesisWords = tokenizeTranscript(hypothesis);

  if (
    referenceWords.length > MAX_TRANSCRIPT_WORDS ||
    hypothesisWords.length > MAX_TRANSCRIPT_WORDS
  ) {
    throw new RangeError(
      "Each transcript must contain at most " + MAX_TRANSCRIPT_WORDS + " normalized words.",
    );
  }

  const rows = referenceWords.length + 1;
  const columns = hypothesisWords.length + 1;
  const distance = Array.from(
    { length: rows },
    () => new Uint32Array(columns),
  );

  for (let row = 0; row < rows; row += 1) distance[row][0] = row;
  for (let column = 0; column < columns; column += 1) {
    distance[0][column] = column;
  }

  for (let row = 1; row < rows; row += 1) {
    for (let column = 1; column < columns; column += 1) {
      const substitutionCost =
        referenceWords[row - 1] === hypothesisWords[column - 1] ? 0 : 1;

      distance[row][column] = Math.min(
        distance[row - 1][column] + 1,
        distance[row][column - 1] + 1,
        distance[row - 1][column - 1] + substitutionCost,
      );
    }
  }

  let row = referenceWords.length;
  let column = hypothesisWords.length;
  let substitutions = 0;
  let deletions = 0;
  let insertions = 0;

  while (row > 0 || column > 0) {
    if (
      row > 0 &&
      column > 0 &&
      referenceWords[row - 1] === hypothesisWords[column - 1] &&
      distance[row][column] === distance[row - 1][column - 1]
    ) {
      row -= 1;
      column -= 1;
      continue;
    }

    if (
      row > 0 &&
      column > 0 &&
      distance[row][column] === distance[row - 1][column - 1] + 1
    ) {
      substitutions += 1;
      row -= 1;
      column -= 1;
      continue;
    }

    if (
      row > 0 &&
      distance[row][column] === distance[row - 1][column] + 1
    ) {
      deletions += 1;
      row -= 1;
      continue;
    }

    if (
      column > 0 &&
      distance[row][column] === distance[row][column - 1] + 1
    ) {
      insertions += 1;
      column -= 1;
      continue;
    }

    throw new Error("Unable to reconstruct transcript alignment.");
  }

  const errors = substitutions + deletions + insertions;

  return {
    referenceWordCount: referenceWords.length,
    hypothesisWordCount: hypothesisWords.length,
    substitutions,
    deletions,
    insertions,
    errors,
    wordErrorRate:
      referenceWords.length === 0 ? null : errors / referenceWords.length,
  };
}

export function runTranscriptionWerCli(
  args: readonly string[],
  write: (value: string) => void = console.log,
  reportError: (message: string) => void = console.error,
): number {
  const [reference, hypothesis, ...extra] = args;
  if (reference === undefined || hypothesis === undefined || extra.length > 0) {
    reportError(
      'Usage: node --experimental-strip-types functions/qa/transcriptionWer.ts "<reference>" "<hypothesis>"',
    );
    return 2;
  }

  write(JSON.stringify(calculateWordErrorRate(reference, hypothesis), null, 2));
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = runTranscriptionWerCli(process.argv.slice(2));
}
