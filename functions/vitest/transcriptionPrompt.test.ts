import { describe, expect, it } from "vitest";
import { buildTranscriptionPrompt } from "../api/transcriptionPrompt.ts";

describe("buildTranscriptionPrompt", () => {
  it.each(["bn", "bn-BD", "BN_bd", " bn "])(
    "preserves colloquial Bengali transcription guidance for %s",
    (language) => {
      const prompt = buildTranscriptionPrompt(language);
      expect(prompt).toContain("বক্তার বলা শব্দ, বাক্যক্রম");
      expect(prompt).toContain("প্রশ্নের ভঙ্গি অপরিবর্তিত রাখুন");
      expect(prompt).toContain("বাংলা ও ইংরেজি মিশিয়ে বললে");
      expect(prompt).not.toContain("আমার সন্ধ্যায়");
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
