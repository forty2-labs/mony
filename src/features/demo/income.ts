import type { IncomeInput, IncomeWithCategory } from '@/features/income/api';
import type { IncomeRow } from '@/shared/types/database';

import { DEMO_USER_ID } from './demoMode';
import { queryLedger } from './ledger';
import { applyPatch } from './patch';
import { clone, getStore, newId, nowIso } from './store';
import type { DemoApi } from './types';

export function newIncome(input: IncomeInput): IncomeRow {
  const now = nowIso();
  // `source` is not part of the input; the column defaults to 'salary'.
  return {
    ...input,
    source: 'salary',
    id: newId(),
    user_id: DEMO_USER_ID,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  };
}

export const income: DemoApi['income'] = {
  async listIncome(filters = {}) {
    return clone(queryLedger(getStore().income, filters)) as IncomeWithCategory[];
  },

  async createIncome(input) {
    const row = newIncome(input);
    getStore().income.push(row);
    return clone(row);
  },

  async updateIncome(id, patch) {
    const row = getStore().income.find((e) => e.id === id);
    if (!row) throw new Error('Income not found');
    applyPatch(row, patch);
    row.updated_at = nowIso();
    return clone(row);
  },

  async deleteIncome(id) {
    const row = getStore().income.find((e) => e.id === id);
    if (row) row.deleted_at = nowIso();
  },
};
