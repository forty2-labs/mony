import { describe, expect, it, vi } from 'vitest';

import { demoSession, leaveDemo } from './demoAuth';
import { DEMO_EMAIL, DEMO_USER_ID, enterDemo, isDemoMode } from './demoMode';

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
