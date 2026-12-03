/**
 * Runs wake-word lifecycle work strictly in enqueue order. A failed task does
 * not block later work, while the caller still receives that task's result.
 */
export function createSerialTaskQueue() {
  let tail: Promise<void> = Promise.resolve();
  return {
    enqueue<T>(task: () => Promise<T> | T): Promise<T> {
      const run = tail.then(task);
      tail = run.then(() => undefined, () => undefined);
      return run;
    },
  };
}

export type SerialTaskQueue = ReturnType<typeof createSerialTaskQueue>;
