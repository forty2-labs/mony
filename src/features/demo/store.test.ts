import { describe, expect, it } from 'vitest';

import { exitDemo } from './demoMode';
import { getStore, nowIso } from './store';

describe('demo store', () => {
  it('returns the same object until the demo is exited', () => {
    const a = getStore();
    expect(getStore()).toBe(a);
    a.expenses.pop();
    exitDemo();
    const b = getStore();
    expect(b).not.toBe(a);
    expect(b.expenses.length).toBe(a.expenses.length + 1);
  });

  it('nowIso is strictly increasing even within one millisecond', () => {
    let prev = nowIso();
    for (let i = 0; i < 1000; i++) {
      const next = nowIso();
      expect(next > prev).toBe(true);
      prev = next;
    }
  });
});
