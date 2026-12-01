import { describe, expect, it } from "vitest";
import {
  buildGeminiTranscriptionInstruction,
  buildTranscriptionPrompt,
} from "../api/transcriptionPrompt.ts";

describe("buildTranscriptionPrompt", () => {
  it.each(["bn", "bn-BD", "BN_bd", " bn "])(
    "returns a short non-instructional Bengali Whisper style seed under the 224-token budget for %s",
    (language) => {
      const prompt = buildTranscriptionPrompt(language);
      expect(prompt).toBe("হ্যালো, আমি বাংলায় ও English-এ কথা বলছি।");
      expect(Buffer.byteLength(prompt!, "utf8")).toBeLessThanOrEqual(150);
      expect(prompt).not.toContain("লিখুন");
      expect(prompt).not.toContain("বদলাবেন না");
    },
  );

  it.each([undefined, null, "", "en", "en-US", "beng"])(
    "does not apply Bengali guidance to %s",
    (language) => {
      expect(buildTranscriptionPrompt(language)).toBeUndefined();
    },
  );

  it("does not coerce non-string language values", () => {
    expect(buildTranscriptionPrompt(123)).toBeUndefined();
  });
});

describe("buildGeminiTranscriptionInstruction", () => {
  it("builds a verbatim Bangladeshi Bengali transcription instruction for bn locales", () => {
    const instruction = buildGeminiTranscriptionInstruction("bn-BD");
    expect(instruction).toContain("Bangladeshi Bengali");
    expect(instruction).toContain("verbatim");
    expect(instruction).toContain("English");
  });

  it("builds language-scoped verbatim instructions for non-Bengali and unknown languages", () => {
    expect(buildGeminiTranscriptionInstruction("en-US")).toContain('language "en"');
    expect(buildGeminiTranscriptionInstruction(undefined)).toContain("language spoken");
  });
});
