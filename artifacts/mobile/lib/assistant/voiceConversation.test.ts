import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  shouldAutoSubmitVoiceTranscript,
  shouldContinueVoiceConversation,
  shouldContinueVoiceSession,
  shouldExpireWakeWordFollowup,
  VOICE_MAX_RECORDING_MS,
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

test('auto-submit off keeps normal manual dictation in the draft', () => {
  assert.equal(shouldAutoSubmitVoiceTranscript(false, null), false);
  assert.equal(shouldAutoSubmitVoiceTranscript(false, 'manual'), false);
  assert.equal(shouldAutoSubmitVoiceTranscript(true, null), true);
  assert.equal(shouldAutoSubmitVoiceTranscript(true, 'manual'), true);
});

test('wake-word conversation submits every turn even when auto-submit is off', () => {
  assert.equal(shouldAutoSubmitVoiceTranscript(false, 'wake'), true);
  assert.equal(shouldAutoSubmitVoiceTranscript(true, 'wake'), true);
});

test('continuous sessions continue only when the mode and auto-submit policy allow it', () => {
  assert.equal(shouldContinueVoiceSession('manual', false), false);
  assert.equal(shouldContinueVoiceSession('manual', true), true);
  assert.equal(shouldContinueVoiceSession('wake', false), true);
  assert.equal(shouldContinueVoiceSession('wake', true), true);
  assert.equal(shouldContinueVoiceSession(null, true), false);
});

test('a spoken turn has a bounded recording safety cap', () => {
  assert.equal(VOICE_MAX_RECORDING_MS, 120_000);
});
