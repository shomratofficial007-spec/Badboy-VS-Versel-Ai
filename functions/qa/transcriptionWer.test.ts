import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import {
  calculateWordErrorRate,
  runTranscriptionWerCli,
} from "./transcriptionWer.ts";

test("normalizes Bengali punctuation and whitespace without changing spoken words", () => {
  assert.deepEqual(
    calculateWordErrorRate(
      "আজ, বিকেলে আমাকে বাজারে যেতে হবে।",
      "আজ বিকেলে আমাকে বাজারে যেতে হবে",
    ),
    {
      referenceWordCount: 6,
      hypothesisWordCount: 6,
      substitutions: 0,
      deletions: 0,
      insertions: 0,
      errors: 0,
      wordErrorRate: 0,
    },
  );
});

test("compares Bengali-English code-switching without case or punctuation noise", () => {
  const result = calculateWordErrorRate(
    "আজকের order টা cancel করো না, শুধু status update দাও।",
    "আজকের ORDER-টা cancel করো না শুধু status update দাও",
  );

  assert.equal(result.errors, 0);
  assert.equal(result.wordErrorRate, 0);
});

test("counts substitutions against reference words", () => {
  assert.deepEqual(
    calculateWordErrorRate("আমি বাজারে যাব", "আমি অফিসে যাব"),
    {
      referenceWordCount: 3,
      hypothesisWordCount: 3,
      substitutions: 1,
      deletions: 0,
      insertions: 0,
      errors: 1,
      wordErrorRate: 1 / 3,
    },
  );
});

test("counts deleted reference words", () => {
  assert.deepEqual(
    calculateWordErrorRate("আমি আজ বাজারে যাব", "আমি বাজারে যাব"),
    {
      referenceWordCount: 4,
      hypothesisWordCount: 3,
      substitutions: 0,
      deletions: 1,
      insertions: 0,
      errors: 1,
      wordErrorRate: 1 / 4,
    },
  );
});

test("counts inserted hypothesis words", () => {
  assert.deepEqual(
    calculateWordErrorRate("আমি বাজারে যাব", "আমি আজ বাজারে যাব"),
    {
      referenceWordCount: 3,
      hypothesisWordCount: 4,
      substitutions: 0,
      deletions: 0,
      insertions: 1,
      errors: 1,
      wordErrorRate: 1 / 3,
    },
  );
});

test("returns a null rate for an empty reference while preserving insertion counts", () => {
  assert.deepEqual(calculateWordErrorRate("", "আজ বিকেলে"), {
    referenceWordCount: 0,
    hypothesisWordCount: 2,
    substitutions: 0,
    deletions: 0,
    insertions: 2,
    errors: 2,
    wordErrorRate: null,
  });
});

test("rejects transcripts above the bounded alignment size", () => {
  const oversized = Array.from({ length: 2_001 }, () => "শব্দ").join(" ");
  assert.throws(() => calculateWordErrorRate(oversized, ""), RangeError);
});

test("formats a local CLI result and reports usage errors", () => {
  const output: string[] = [];
  const errors: string[] = [];
  const status = runTranscriptionWerCli(
    ["আমি আজ বাজারে যাব", "আমি বাজারে যাব"],
    (value) => output.push(value),
    (message) => errors.push(message),
  );

  assert.equal(status, 0);
  assert.equal(errors.length, 0);
  assert.equal(JSON.parse(output[0]).deletions, 1);

  const usageStatus = runTranscriptionWerCli(
    [],
    () => undefined,
    (message) => errors.push(message),
  );
  assert.equal(usageStatus, 2);
  assert.match(errors[0], /Usage:/);
});

test("runs through the documented Node CLI entry point", () => {
  const script = fileURLToPath(new URL("./transcriptionWer.ts", import.meta.url));
  const result = spawnSync(
    process.execPath,
    [
      "--experimental-strip-types",
      script,
      "আজ বিকেলে",
      "আজ বিকেলে",
    ],
    { encoding: "utf8" },
  );

  assert.equal(result.status, 0);
  assert.equal(JSON.parse(result.stdout).wordErrorRate, 0);
});
