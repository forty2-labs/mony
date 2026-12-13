import type { BudgetRow } from '@/shared/types/database';

import { DEMO_USER_ID } from './demoMode';
import { clone, getStore, newId, nowIso } from './store';
import type { DemoApi } from './types';

/** "YYYY-MM" -> the first-of-month date string budgets are keyed on. */
const period = (month: string) => `${month}-01`;

/** Insert or update on `unique (user_id, category_id, period_month)`, like the real upsert. */
function upsertRow(month: string, category_id: string, amount_base: number): BudgetRow {
  const s = getStore();
  const period_month = period(month);
  const now = nowIso();
  const existing = s.budgets.find(
    (b) => b.category_id === category_id && b.period_month === period_month,
  );
  if (existing) {
    existing.amount_base = amount_base;
    existing.updated_at = now;
    return existing;
  }
  const row: BudgetRow = {
    id: newId(),
    user_id: DEMO_USER_ID,
    category_id,
    period_month,
    amount_base,
    created_at: now,
    updated_at: now,
  };
  s.budgets.push(row);
  return row;
}

export const budgets: DemoApi['budgets'] = {
  async listBudgets(month) {
    return clone(getStore().budgets.filter((b) => b.period_month === period(month)));
  },

  async spendByCategory(month) {
    const prefix = `${month}-`;
    const totals: Record<string, number> = {};
    for (const e of getStore().expenses) {
      if (e.deleted_at || !e.category_id || !e.occurred_on.startsWith(prefix)) continue;
      totals[e.category_id] = (totals[e.category_id] ?? 0) + Number(e.amount_base);
    }
    return totals;
  },

  async upsertBudget(month, input) {
    return clone(upsertRow(month, input.category_id, input.amount_base));
  },

  async deleteBudget(id) {
    const s = getStore();
    s.budgets = s.budgets.filter((b) => b.id !== id);
  },

  // The real copy is an upsert, so budgets already in `toMonth` are overwritten.
  async copyBudgets(fromMonth, toMonth) {
    const source = clone(getStore().budgets.filter((b) => b.period_month === period(fromMonth)));
    for (const b of source) {
      if (b.category_id) upsertRow(toMonth, b.category_id, Number(b.amount_base));
    }
    return source.length;
  },
};
