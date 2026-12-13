import { afterEach, describe, expect, it, vi } from 'vitest';

import { canStartDemo, demoSession, leaveDemo, shouldIgnoreAuthEvent } from './demoAuth';
import { DEMO_EMAIL, DEMO_USER_ID, enterDemo, exitDemo, isDemoMode } from './demoMode';

afterEach(() => exitDemo());

describe('demoSession', () => {
  it('is a fake signed-in session for the demo user', () => {
    const s = demoSession();
    expect(s.user.id).toBe(DEMO_USER_ID);
    expect(s.user.email).toBe(DEMO_EMAIL);
    expect(s.user.user_metadata.display_name).toBe('Alex');
    expect(s.expires_at).toBeGreaterThan(Date.now() / 1000 + 10 * 365 * 86400);
  });
});

describe('leaveDemo', () => {
  it('exits demo mode and hard-navigates', () => {
    enterDemo();
    const go = vi.fn();
    leaveDemo('/login?mode=signup', go);
    expect(isDemoMode()).toBe(false);
    expect(go).toHaveBeenCalledWith('/login?mode=signup');
  });
  it('defaults to /', () => {
    const go = vi.fn();
    leaveDemo(undefined, go);
    expect(go).toHaveBeenCalledWith('/');
  });
});

describe('canStartDemo', () => {
  it('allows signed-out visitors and an existing demo session', () => {
    expect(canStartDemo(null)).toBe(true);
    expect(canStartDemo(demoSession())).toBe(true);
  });
  it('refuses while a real session is active', () => {
    const real = demoSession();
    real.user.id = '11111111-1111-4111-8111-111111111111';
    expect(canStartDemo(real)).toBe(false);
  });
});

describe('shouldIgnoreAuthEvent', () => {
  it('ignores Supabase auth events only while in demo mode', () => {
    expect(shouldIgnoreAuthEvent()).toBe(false);
    enterDemo();
    expect(shouldIgnoreAuthEvent()).toBe(true);
  });
});
