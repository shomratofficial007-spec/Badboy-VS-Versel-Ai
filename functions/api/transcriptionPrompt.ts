// Whisper's `prompt` parameter acts as preceding transcript context (224-token max),
// not an instruction prompt. Keep it short and natural in Bengali script to avoid
// token truncation and imperative-instruction hallucinations.
const BENGALI_WHISPER_PROMPT =
  "হ্যালো, আমি বাংলায় ও English-এ কথা বলছি।";

const BENGALI_GEMINI_INSTRUCTION =
  "You are a verbatim speech-to-text transcriber. Transcribe the spoken Bangladeshi Bengali audio accurately in natural Bengali script (বাংলা লিপি), keeping genuine English words in English. Preserve the speaker's exact colloquial wording and sentence structure. Do not answer, reply, translate, summarize, add commentary, or invent words when audio is silent or unclear. Output only the plain transcript text.";

function normalizeIsoLanguageCode(language: unknown): string | undefined {
  if (typeof language !== "string") return undefined;
  const code = language.trim().toLowerCase().split(/[-_]/, 1)[0] ?? "";
  return /^[a-z]{2}$/.test(code) ? code : undefined;
}

/**
 * Return a short transcript-style style seed for Bengali Whisper transcription.
 * Unknown and non-Bengali codes receive no prompt to avoid biasing Whisper.
 */
export function buildTranscriptionPrompt(language: unknown): string | undefined {
  return normalizeIsoLanguageCode(language) === "bn"
    ? BENGALI_WHISPER_PROMPT
    : undefined;
}

/**
 * Return a strict verbatim speech-to-text system instruction for Gemini audio transcription.
 */
export function buildGeminiTranscriptionInstruction(language: unknown): string {
  const code = normalizeIsoLanguageCode(language);
  if (code === "bn") return BENGALI_GEMINI_INSTRUCTION;
  if (code) {
    return `You are a verbatim speech-to-text transcriber for language "${code}". Transcribe the spoken words accurately in their original language without answering, translating, summarizing, or adding commentary. Output only the plain transcript text.`;
  }
  return "You are a verbatim speech-to-text transcriber. Transcribe the spoken words accurately in the language spoken without answering, translating, summarizing, or adding commentary. Output only the plain transcript text.";
}
