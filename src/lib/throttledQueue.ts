export function createThrottledQueue(intervalMs = 1100) {
  let lastRun = 0;
  const queue: Array<{ fn: () => Promise<void>; signal?: AbortSignal }> = [];
  let running = false;

  async function process() {
    if (running) return;
    running = true;

    while (queue.length > 0) {
      const entry = queue.shift()!;
      if (entry.signal?.aborted) continue;

      const now = Date.now();
      const wait = Math.max(0, intervalMs - (now - lastRun));
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      if (entry.signal?.aborted) continue;

      lastRun = Date.now();
      await entry.fn();
    }

    running = false;
  }

  return {
    enqueue<T>(fn: () => Promise<T>, signal?: AbortSignal): Promise<T> {
      return new Promise<T>((resolve, reject) => {
        queue.push({
          fn: async () => {
            try {
              resolve(await fn());
            } catch (e) {
              reject(e);
            }
          },
          signal,
        });
        process();
      });
    },
    clear() {
      queue.length = 0;
    },
  };
}
