import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  shouldAutoSubmitVoiceTranscript,
  shouldContinueVoiceConversation,
  shouldExpireWakeWordFollowup,
  WAKE_WORD_FOLLOWUP_TIMEOUT_MS,
} from './voiceConversation';

test('Hey Badboy follow-up waits 25 seconds before returning to wake-word standby', () => {
  assert.equal(WAKE_WORD_FOLLOWUP_TIMEOUT_MS, 25_000);
  assert.equal(shouldExpireWakeWordFollowup('wake', false), true);
  assert.equal(shouldExpireWakeWordFollowup('wake', true), false);
});

test('manual microphone sessions do not expire from an idle timeout', () => {
  assert.equal(shouldExpireWakeWordFollowup('manual', false), false);
  assert.equal(shouldContinueVoiceConversation('manual', true), true);
});

test('a stopped or missing voice session cannot restart capture', () => {
  assert.equal(shouldContinueVoiceConversation('manual', false), false);
  assert.equal(shouldContinueVoiceConversation('wake', false), false);
  assert.equal(shouldContinueVoiceConversation(null, true), false);
});

test('voice transcript auto-submit obeys the setting outside a continuous session', () => {
  assert.equal(shouldAutoSubmitVoiceTranscript(false, null), false);
  assert.equal(shouldAutoSubmitVoiceTranscript(true, null), true);
});

test('continuous wake-word and manual sessions submit their transcripts even when auto-submit setting is off', () => {
  assert.equal(shouldAutoSubmitVoiceTranscript(false, 'wake'), true);
  assert.equal(shouldAutoSubmitVoiceTranscript(false, 'manual'), true);
});
