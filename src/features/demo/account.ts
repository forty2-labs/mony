import { DEMO_UNAVAILABLE } from './demoMode';
import { clone, getStore, nowIso } from './store';
import type { DemoApi } from './types';

export const account: DemoApi['account'] = {
  async exportAllData() {
    const s = getStore();
    // Same envelope and table order as the real export; the demo holds no rates or audit rows.
    const payload = {
      format: 'mony-export',
      version: 1,
      exported_at: nowIso(),
      profile: clone(s.profile),
      categories: clone(s.categories),
      expenses: clone(s.expenses),
      income: clone(s.income),
      budgets: clone(s.budgets),
      savings_goals: clone(s.goals),
      loans: clone(s.loans),
      subscriptions: clone(s.subscriptions),
      exchange_rates: [],
      audit_logs: [],
    };
    return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  },

  async deleteAccount() {
    throw new Error(DEMO_UNAVAILABLE);
  },
};
