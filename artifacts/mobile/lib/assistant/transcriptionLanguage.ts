/** Convert a locale to ISO-639-1; an empty locale leaves language detection to the transcription provider. */
export function getTranscriptionLanguageCode(language: string): string {
  const normalized = language.trim().toLowerCase();
  if (!normalized) return '';
  const languageCode = normalized.split(/[-_]/, 1)[0] ?? '';
  return /^[a-z]{2}$/.test(languageCode) ? languageCode : 'en';
}
