import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { enterDemo, exitDemo, isDemoMode, onDemoReset } from './demoMode';

function fakeStorage(throwOnSet = false) {
  const m = new Map<string, string>();
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (throwOnSet) throw new Error('blocked');
      m.set(k, v);
    },
    removeItem: (k: string) => void m.delete(k),
  };
}

describe('demoMode', () => {
  beforeEach(() => {
    vi.stubGlobal('sessionStorage', fakeStorage());
    exitDemo();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('starts false', () => {
    expect(isDemoMode()).toBe(false);
  });

  it('enterDemo sets the flag and stores it in sessionStorage', () => {
    enterDemo();
    expect(isDemoMode()).toBe(true);
    expect(sessionStorage.getItem('mony:demo')).toBe('1');
  });

  it('exitDemo clears the flag and runs reset callbacks once', () => {
    const cb = vi.fn();
    const off = onDemoReset(cb);
    enterDemo();
    exitDemo();
    expect(isDemoMode()).toBe(false);
    expect(cb).toHaveBeenCalledTimes(1);
    off();
    exitDemo();
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('still toggles when sessionStorage throws', () => {
    vi.stubGlobal('sessionStorage', fakeStorage(true));
    enterDemo();
    expect(isDemoMode()).toBe(true);
    exitDemo();
    expect(isDemoMode()).toBe(false);
  });
});
