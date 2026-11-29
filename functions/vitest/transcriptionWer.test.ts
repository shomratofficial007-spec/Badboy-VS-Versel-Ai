import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { calculateWordErrorRate } from "../qa/transcriptionWer.ts";

describe("calculateWordErrorRate", () => {
  it("normalizes Bengali punctuation and whitespace without changing spoken words", () => {
    expect(
      calculateWordErrorRate(
        "আজ, বিকেলে আমাকে বাজারে যেতে হবে।",
        "আজ বিকেলে আমাকে বাজারে যেতে হবে",
      ),
    ).toEqual({
      referenceWordCount: 6,
      hypothesisWordCount: 6,
      substitutions: 0,
      deletions: 0,
      insertions: 0,
      errors: 0,
      wordErrorRate: 0,
    });
  });

  it("compares Bengali-English code-switching without case or punctuation noise", () => {
    const result = calculateWordErrorRate(
      "আজকের order টা cancel করো না, শুধু status update দাও।",
      "আজকের ORDER-টা cancel করো না শুধু status update দাও",
    );

    expect(result.errors).toBe(0);
    expect(result.wordErrorRate).toBe(0);
  });

  it("counts substitutions against reference words", () => {
    expect(calculateWordErrorRate("আমি বাজারে যাব", "আমি অফিসে যাব")).toMatchObject({
      substitutions: 1,
      deletions: 0,
      insertions: 0,
      errors: 1,
      wordErrorRate: 1 / 3,
    });
  });

  it("counts deleted reference words", () => {
    expect(
      calculateWordErrorRate("আমি আজ বাজারে যাব", "আমি বাজারে যাব"),
    ).toMatchObject({
      substitutions: 0,
      deletions: 1,
      insertions: 0,
      errors: 1,
      wordErrorRate: 1 / 4,
    });
  });

  it("counts inserted hypothesis words", () => {
    expect(
      calculateWordErrorRate("আমি বাজারে যাব", "আমি আজ বাজারে যাব"),
    ).toMatchObject({
      substitutions: 0,
      deletions: 0,
      insertions: 1,
      errors: 1,
      wordErrorRate: 1 / 3,
    });
  });

  it("returns a null rate for an empty reference while preserving insertion counts", () => {
    expect(calculateWordErrorRate("", "আজ বিকেলে")).toMatchObject({
      referenceWordCount: 0,
      hypothesisWordCount: 2,
      substitutions: 0,
      deletions: 0,
      insertions: 2,
      errors: 2,
      wordErrorRate: null,
    });
  });

  it("rejects transcripts above the bounded alignment size", () => {
    const oversized = Array.from({ length: 2_001 }, () => "শব্দ").join(" ");
    expect(() => calculateWordErrorRate(oversized, "")).toThrow(RangeError);
  });

  it("prints a JSON WER result from the local CLI", () => {
    const result = spawnSync(
      process.execPath,
      [
        "--experimental-strip-types",
        "functions/qa/transcriptionWerCli.mjs",
        "আমি আজ বাজারে যাব",
        "আমি বাজারে যাব",
      ],
      { encoding: "utf8" },
    );

    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({
      deletions: 1,
      errors: 1,
      wordErrorRate: 1 / 4,
    });
  });

  it("rejects missing CLI arguments with a usage message", () => {
    const result = spawnSync(
      process.execPath,
      ["--experimental-strip-types", "functions/qa/transcriptionWerCli.mjs"],
      { encoding: "utf8" },
    );

    expect(result.status).toBe(2);
    expect(result.stderr).toContain("Usage:");
  });

});
