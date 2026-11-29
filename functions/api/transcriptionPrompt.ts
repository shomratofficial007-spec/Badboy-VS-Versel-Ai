const BENGALI_TRANSCRIPTION_PROMPT =
  "বাংলাদেশের মানুষের স্বাভাবিক কথ্য বাংলা হুবহু বাংলা লিপিতে লিখুন। বক্তার বলা শব্দ, বাক্যক্রম, কথ্য রূপ এবং প্রশ্নের ভঙ্গি অপরিবর্তিত রাখুন। কাছাকাছি ধ্বনির শব্দ, নাম বা বাক্য নিজে থেকে অনুমান করে বদলাবেন না। কোনো কথা বাদ দেবেন না, পুনরাবৃত্তি তৈরি করবেন না, অনুবাদ বা সারাংশ করবেন না। বক্তা বাংলা ও ইংরেজি মিশিয়ে বললে সেই ভাষা-বদল অক্ষুণ্ণ রাখুন; স্পষ্ট ইংরেজি শব্দ ইংরেজিতেই লিখুন।";

/**
 * Return a transcription-only prompt for Bengali audio. Unknown and non-Bengali
 * language codes deliberately receive no prompt to avoid biasing transcription.
 */
export function buildTranscriptionPrompt(language: unknown): string | undefined {
  if (typeof language !== "string") return undefined;
  const normalizedLanguage = language.trim().toLowerCase().split(/[-_]/, 1)[0];
  return normalizedLanguage === "bn" ? BENGALI_TRANSCRIPTION_PROMPT : undefined;
}
