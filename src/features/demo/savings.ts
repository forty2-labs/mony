import type { SavingsGoalRow } from '@/shared/types/database';

import { DEMO_USER_ID } from './demoMode';
import { applyPatch } from './patch';
import { clone, getStore, newId, nowIso } from './store';
import type { DemoApi } from './types';

const find = (id: string) => getStore().goals.find((g) => g.id === id);

export const savings: DemoApi['savings'] = {
  async listGoals() {
    return clone(getStore().goals).sort((a, b) => a.created_at.localeCompare(b.created_at));
  },

  async createGoal(input) {
    const now = nowIso();
    const row: SavingsGoalRow = {
      ...input,
      id: newId(),
      user_id: DEMO_USER_ID,
      created_at: now,
      updated_at: now,
    };
    getStore().goals.push(row);
    return clone(row);
  },

  async updateGoal(id, patch) {
    const row = find(id);
    if (!row) throw new Error('Savings goal not found');
    applyPatch(row, patch);
    row.updated_at = nowIso();
    return clone(row);
  },

  // Mirrors contribute_to_goal(): non-zero delta, balance clamped at zero.
  async contribute(id, delta) {
    if (!delta) throw Object.assign(new Error('Amount must not be zero'), { code: '22023' });
    const row = find(id);
    if (!row) throw Object.assign(new Error('Savings goal not found'), { code: 'P0002' });
    row.current_amount_base = Math.max(
      0,
      Math.round((row.current_amount_base + delta) * 100) / 100,
    );
    row.updated_at = nowIso();
    return clone(row);
  },

  async deleteGoal(id) {
    const s = getStore();
    s.goals = s.goals.filter((g) => g.id !== id);
  },
};
