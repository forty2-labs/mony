import type { ExpenseInput, ExpenseWithCategory } from '@/features/expenses/api';
import type { ExpenseRow } from '@/shared/types/database';

import { DEMO_USER_ID } from './demoMode';
import { queryLedger } from './ledger';
import { applyPatch } from './patch';
import { clone, getStore, newId, nowIso } from './store';
import type { DemoApi } from './types';

export function newExpense(input: ExpenseInput): ExpenseRow {
  const now = nowIso();
  return {
    ...input,
    id: newId(),
    user_id: DEMO_USER_ID,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  };
}

export const expenses: DemoApi['expenses'] = {
  async listExpenses(filters = {}) {
    return clone(queryLedger(getStore().expenses, filters)) as ExpenseWithCategory[];
  },

  async createExpense(input) {
    const row = newExpense(input);
    getStore().expenses.push(row);
    return clone(row);
  },

  async updateExpense(id, patch) {
    const row = getStore().expenses.find((e) => e.id === id);
    if (!row) throw new Error('Expense not found');
    applyPatch(row, patch);
    row.updated_at = nowIso();
    return clone(row);
  },

  async deleteExpense(id) {
    const row = getStore().expenses.find((e) => e.id === id);
    if (row) row.deleted_at = nowIso();
  },
};
