/**
 * Runs wake-word lifecycle work strictly in enqueue order. A failed task is
 * swallowed so it cannot block a cleanup stop or the next effect's start.
 */
export function createSerialTaskQueue() {
  let tail: Promise<unknown> = Promise.resolve();
  return {
    enqueue(task: () => Promise<unknown> | unknown): Promise<void> {
      const run = tail
        .then(task)
        .then(() => undefined, () => undefined);
      tail = run;
      return run;
    },
  };
}

export type SerialTaskQueue = ReturnType<typeof createSerialTaskQueue>;
