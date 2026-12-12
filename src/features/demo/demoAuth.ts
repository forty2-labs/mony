import type { Session } from '@supabase/supabase-js';

import { DEMO_EMAIL, DEMO_USER_ID, exitDemo } from './demoMode';

/** A fake signed-in session. Its tokens are dummies and are never sent anywhere. */
export function demoSession(): Session {
  const createdAt = new Date().toISOString();
  return {
    access_token: 'demo-access-token',
    refresh_token: 'demo-refresh-token',
    token_type: 'bearer',
    expires_in: 60 * 60 * 24 * 365 * 100,
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365 * 100,
    user: {
      id: DEMO_USER_ID,
      email: DEMO_EMAIL,
      user_metadata: { display_name: 'Alex' },
      app_metadata: {},
      aud: 'authenticated',
      created_at: createdAt,
    },
  };
}

/** Leave the demo and hard-navigate (a full reload resets every in-memory cache cleanly). */
export function leaveDemo(
  to = '/',
  navigate: (url: string) => void = (url) => window.location.assign(url),
): void {
  exitDemo();
  navigate(to);
}
