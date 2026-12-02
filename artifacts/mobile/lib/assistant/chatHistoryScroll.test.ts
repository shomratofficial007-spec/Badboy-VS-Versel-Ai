import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CHAT_LATEST_EDGE_THRESHOLD_PX,
  isNearLatestMessageList,
} from './chatHistoryScroll';

test('treats the newest-message edge and its threshold as near latest', () => {
  assert.equal(isNearLatestMessageList(0), true);
  assert.equal(isNearLatestMessageList(CHAT_LATEST_EDGE_THRESHOLD_PX), true);
  assert.equal(isNearLatestMessageList(49), false);
});

test('keeps a reader browsing older messages away from automatic scrolling', () => {
  assert.equal(isNearLatestMessageList(180), false);
  assert.equal(isNearLatestMessageList(2_000), false);
});

test('rejects invalid offsets and thresholds instead of auto-scrolling', () => {
  assert.equal(isNearLatestMessageList(Number.NaN), false);
  assert.equal(isNearLatestMessageList(Number.POSITIVE_INFINITY), false);
  assert.equal(isNearLatestMessageList(-1), false);
  assert.equal(isNearLatestMessageList(0, -1), false);
  assert.equal(isNearLatestMessageList(0, Number.NaN), false);
});
