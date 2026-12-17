type QueueEntry = {
  resolve: () => void;
  reject: (error: unknown) => void;
};

let failedQueue: QueueEntry[] = [];

export function enqueueRefreshWaiter(): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    failedQueue.push({ resolve, reject });
  });
}

export function resolveRefreshQueue(): void {
  const queue = failedQueue;
  failedQueue = [];
  for (const entry of queue) {
    entry.resolve();
  }
}

export function rejectRefreshQueue(error: unknown): void {
  const queue = failedQueue;
  failedQueue = [];
  for (const entry of queue) {
    entry.reject(error);
  }
}

export function getRefreshQueueSize(): number {
  return failedQueue.length;
}
