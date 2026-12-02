export const WAKE_WORD_FOLLOWUP_TIMEOUT_MS = 25_000;

/** Exact offline/standby notification shown after the user closes a voice session. */
export const VOICE_STANDBY_NOTIFICATION_TEXT = "Badboy AI Offline — আবার সক্রিয় করতে বলুন, ‘Hey Badboy’।";

/** Safety cap for a single spoken turn; continuous sessions start a fresh turn afterwards. */
export const VOICE_MAX_RECORDING_MS = 120_000;

export type VoiceConversationMode = 'wake' | 'manual' | 'live' | null;

/** Manual voice stays open until the user stops it; wake-word follow-up expires only before speech starts. */
export function shouldExpireWakeWordFollowup(
  mode: VoiceConversationMode,
  speechDetected: boolean,
): boolean {
  return mode === 'wake' && !speechDetected;
}

/** A follow-up capture may restart only while the originating voice session is still active. */
export function shouldContinueVoiceConversation(
  mode: VoiceConversationMode,
  active: boolean,
): boolean {
  return active && mode !== null;
}

/**
 * Manual dictation always remains editable in the composer until the user sends it.
 * Wake-word turns follow the auto-submit setting; explicit live sessions submit continuously.
 */
export function shouldAutoSubmitVoiceTranscript(
  autoSubmitEnabled: boolean,
  sessionMode: VoiceConversationMode,
): boolean {
  return sessionMode === 'live' || (sessionMode === 'wake' && autoSubmitEnabled);
}

/** Automatic assistant speech is allowed only inside an active voice conversation. */
export function shouldSpeakAssistantReply(
  voiceSessionActive: boolean,
  voiceOutputEnabled: boolean,
): boolean {
  return voiceSessionActive && voiceOutputEnabled;
}

/** Only enabled wake-word auto-submit and explicit live sessions restart capture automatically. */
export function shouldContinueVoiceSession(
  sessionMode: VoiceConversationMode,
  autoSubmitEnabled: boolean,
): boolean {
  return sessionMode === 'live' || (sessionMode === 'wake' && autoSubmitEnabled);
}


/** Auto-submit only when the recognizer supplies an explicit, finite confidence score. */
export function isSpeechConfidenceAcceptable(
  confidence: number | null | undefined,
  minimum = 0.55,
): boolean {
  return typeof confidence === 'number' &&
    Number.isFinite(confidence) &&
    confidence >= minimum &&
    confidence <= 1 &&
    Number.isFinite(minimum) &&
    minimum >= 0 &&
    minimum <= 1;
}
