export const WAKE_WORD_FOLLOWUP_TIMEOUT_MS = 25_000;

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
 * Only an explicitly activated Hey Badboy wake-word conversation auto-submits turns.
 */
export function shouldAutoSubmitVoiceTranscript(
  autoSubmitEnabled: boolean,
  sessionMode: VoiceConversationMode,
): boolean {
  return sessionMode === 'live' || (sessionMode === 'wake' && autoSubmitEnabled);
}

/** Only a Hey Badboy wake-word session may automatically start another capture. */
export function shouldContinueVoiceSession(
  sessionMode: VoiceConversationMode,
  autoSubmitEnabled: boolean,
): boolean {
  return sessionMode === 'live' || (sessionMode === 'wake' && autoSubmitEnabled);
}
