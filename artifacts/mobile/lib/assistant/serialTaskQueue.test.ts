import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSerialTaskQueue } from './serialTaskQueue';

test('serial task queue waits for an in-flight start before cleanup stop and the next start', async () => {
  const queue = createSerialTaskQueue();
  const order: string[] = [];
  let releaseStart: () => void = () => {};
  const startGate = new Promise<void>((resolve) => { releaseStart = resolve; });

  const start = queue.enqueue(async () => {
    order.push('start:begin');
    await startGate;
    order.push('start:end');
  });
  const cleanupStop = queue.enqueue(async () => {
    order.push('cleanup-stop');
  });
  const nextStart = queue.enqueue(async () => {
    order.push('next-start');
  });

  await Promise.resolve();
  assert.deepEqual(order, ['start:begin']);
  releaseStart();
  await Promise.all([start, cleanupStop, nextStart]);
  assert.deepEqual(order, ['start:begin', 'start:end', 'cleanup-stop', 'next-start']);
});

test('a rejected task does not block later lifecycle work', async () => {
  const queue = createSerialTaskQueue();
  const order: string[] = [];

  await assert.rejects(queue.enqueue(() => {
    throw new Error('permission request failed');
  }), /permission request failed/);
  await queue.enqueue(() => {
    order.push('next-start');
  });

  assert.deepEqual(order, ['next-start']);
});
