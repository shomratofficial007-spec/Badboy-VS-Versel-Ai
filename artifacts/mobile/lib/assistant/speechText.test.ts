import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sanitizeSpeechText } from './speechText';

test('removes Bengali and English punctuation while retaining sentence pauses', () => {
  assert.equal(
    sanitizeSpeechText('হ্যালো, তুমি কেমন আছো? আমি ভালো আছি!'),
    'হ্যালো\nতুমি কেমন আছো\nআমি ভালো আছি',
  );
});

test('removes special symbols without speaking them or changing visible source text', () => {
  const visibleText = 'Hello #Badboy @user $10 50% & friends * wow.';
  const spokenText = sanitizeSpeechText(visibleText);
  assert.equal(spokenText, 'Hello Badboy user 10 50 friends wow');
  assert.equal(visibleText, 'Hello #Badboy @user $10 50% & friends * wow.');
});

test('keeps decimal numbers readable and preserves English and Bengali words', () => {
  assert.equal(
    sanitizeSpeechText('Version 3.8 is ready; বাংলা ও English একসাথে।'),
    'Version 3.8 is ready\nবাংলা ও English একসাথে',
  );
});

test('returns an empty string for punctuation-only or symbol-only input', () => {
  assert.equal(sanitizeSpeechText('?!... — # @ $ % & *'), '');
});
