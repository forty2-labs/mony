import { describe, expect, it } from 'vitest';

import { exitDemo } from './demoMode';
import { getStore } from './store';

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
});
