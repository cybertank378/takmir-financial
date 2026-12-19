const activeControllers = new Map<string, AbortController>();

export function createAbortController(key?: string): AbortController {
  if (key) {
    const existing = activeControllers.get(key);
    if (existing) {
      existing.abort();
    }
    const controller = new AbortController();
    activeControllers.set(key, controller);
    return controller;
  }

  return new AbortController();
}

export function clearAbortController(key?: string): void {
  if (key) {
    activeControllers.delete(key);
  }
}

export function abortRequest(key: string): void {
  const controller = activeControllers.get(key);
  if (controller) {
    controller.abort();
    activeControllers.delete(key);
  }
}

export function abortAllRequests(): void {
  for (const controller of activeControllers.values()) {
    controller.abort();
  }
  activeControllers.clear();
}
