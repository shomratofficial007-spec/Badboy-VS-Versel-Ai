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

test('keeps contractions and possessives as one word', () => {
  assert.equal(
    sanitizeSpeechText("I don't know. It's John's book, and O'Brien agrees."),
    "I dont know\nIts Johns book\nand OBrien agrees",
  );
});

test('handles initialisms, initials and domain-style periods without false sentence pauses', () => {
  assert.equal(
    sanitizeSpeechText('The U.S.A. and U.K. are far. J. K. Rowling wrote it. Visit example.com.'),
    'The USA and UK are far\nJ K Rowling wrote it\nVisit example com',
  );
});

test('honors Arabic, Urdu and CJK sentence punctuation as pauses', () => {
  assert.equal(
    sanitizeSpeechText('هذا سؤال؟ نعم، هذا جواب۔ これは質問ですか？ はい、そうです。'),
    'هذا سؤال\nنعم\nهذا جواب\nこれは質問ですか\nはい\nそうです',
  );
});

test('never concatenates words separated by punctuation or symbols', () => {
  assert.equal(
    sanitizeSpeechText('Hello,world—again...done #tag @user 50%'),
    'Hello\nworld again\ndone tag user 50',
  );
});

test('retains numeric separators and punctuation inside numbers', () => {
  assert.equal(
    sanitizeSpeechText("1,000.50 3.8.1 1'000 ١٢٫٥"),
    "1,000.50 3.8.1 1'000 ١٢٫٥",
  );
});
