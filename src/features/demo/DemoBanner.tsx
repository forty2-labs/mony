import { useAuth } from '@/features/auth/AuthProvider';

import { leaveDemo } from './demoAuth';
import { isDemoMode } from './demoMode';

/** Notice across the top of the app while in the demo. */
export function DemoBanner() {
  const { signOut } = useAuth();
  if (!isDemoMode()) return null;

  return (
    <div
      role="status"
      className="relative z-40 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 bg-brand px-4 py-2 text-sm text-brand-fg"
    >
      <p className="font-medium">
        You&apos;re trying mony with sample data. Changes reset when you refresh.
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => leaveDemo('/login?mode=signup')}
          className="rounded-full bg-brand-fg px-3 py-1 text-xs font-semibold text-brand transition hover:brightness-95"
        >
          Create your account
        </button>
        <button
          type="button"
          onClick={() => void signOut()}
          className="rounded-full border border-brand-fg/50 px-3 py-1 text-xs font-semibold transition hover:bg-brand-fg/10"
        >
          Exit demo
        </button>
      </div>
    </div>
  );
}
