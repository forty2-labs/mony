/**
 * Demo-mode flag. Lives in sessionStorage so a refresh stays in the demo (with fresh data) and a
 * new tab starts as a real session; falls back to memory when storage is blocked.
 */
const KEY = 'mony:demo';

export const DEMO_UNAVAILABLE = 'Not available in the demo';
export const DEMO_USER_ID = '00000000-0000-4000-8000-0000000de300';
export const DEMO_EMAIL = 'alex@demo.mony';

let memoryFlag = false;
const resetCallbacks = new Set<() => void>();

export function isDemoMode(): boolean {
  try {
    if (globalThis.sessionStorage?.getItem(KEY) === '1') return true;
  } catch {
    /* storage blocked: use the in-memory flag */
  }
  return memoryFlag;
}

export function enterDemo(): void {
  memoryFlag = true;
  try {
    globalThis.sessionStorage?.setItem(KEY, '1');
  } catch {
    /* storage blocked: memory flag is enough */
  }
}

export function exitDemo(): void {
  memoryFlag = false;
  try {
    globalThis.sessionStorage?.removeItem(KEY);
  } catch {
    /* storage blocked */
  }
  resetCallbacks.forEach((cb) => cb());
}

/** Register a callback run on exitDemo (the store resets itself here). Returns an unsubscribe. */
export function onDemoReset(cb: () => void): () => void {
  resetCallbacks.add(cb);
  return () => {
    resetCallbacks.delete(cb);
  };
}
