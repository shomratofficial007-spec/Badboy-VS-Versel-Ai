export const WAKE_WORD_FOLLOWUP_TIMEOUT_MS = 25_000;

export type VoiceConversationMode = 'wake' | 'manual' | null;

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

/** Submit voice transcripts only when auto-submit is enabled or a continuous voice session owns the turn. */
export function shouldAutoSubmitVoiceTranscript(
  autoSubmitEnabled: boolean,
  sessionMode: VoiceConversationMode,
): boolean {
  return autoSubmitEnabled || sessionMode !== null;
}
