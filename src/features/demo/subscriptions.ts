import type { SubscriptionRow } from '@/shared/types/database';

import { DEMO_USER_ID } from './demoMode';
import { applyPatch } from './patch';
import { clone, getStore, newId, nowIso } from './store';
import type { DemoApi } from './types';

export const subscriptions: DemoApi['subscriptions'] = {
  // is_active desc, then next_payment_date asc with nulls last.
  async listSubscriptions() {
    return clone(getStore().subscriptions).sort((a, b) => {
      if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
      if (a.next_payment_date === b.next_payment_date) return 0;
      if (a.next_payment_date === null) return 1;
      if (b.next_payment_date === null) return -1;
      return a.next_payment_date.localeCompare(b.next_payment_date);
    });
  },

  async createSubscription(input) {
    const now = nowIso();
    const row: SubscriptionRow = {
      ...input,
      id: newId(),
      user_id: DEMO_USER_ID,
      created_at: now,
      updated_at: now,
    };
    getStore().subscriptions.push(row);
    return clone(row);
  },

  async updateSubscription(id, patch) {
    const row = getStore().subscriptions.find((s) => s.id === id);
    if (!row) throw new Error('Subscription not found');
    applyPatch(row, patch);
    row.updated_at = nowIso();
    return clone(row);
  },

  async deleteSubscription(id) {
    const s = getStore();
    s.subscriptions = s.subscriptions.filter((x) => x.id !== id);
  },
};
