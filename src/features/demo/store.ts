import { onDemoReset } from './demoMode';
import { type DemoData, generateDemoData } from './generate';

let store: DemoData | undefined;
let lastMs = 0;

// Leaving the demo drops the store, so the next visit starts from fresh generated data.
onDemoReset(() => {
  store = undefined;
  lastMs = 0;
});

export function getStore(): DemoData {
  store ??= generateDemoData(new Date());
  return store;
}

export const newId = (): string => crypto.randomUUID();
/** Strictly increasing, so rows created in the same millisecond still sort in creation order. */
export const nowIso = (): string => {
  lastMs = Math.max(Date.now(), lastMs + 1);
  return new Date(lastMs).toISOString();
};
export const clone = <T>(v: T): T => structuredClone(v);
