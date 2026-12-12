import { newExpense } from './expenses';
import { newIncome } from './income';
import { getStore } from './store';
import type { DemoApi } from './types';

export const importApi: DemoApi['import'] = {
  async bulkImport(payload) {
    const s = getStore();
    s.expenses.push(...payload.expenses.map(newExpense));
    s.income.push(...payload.income.map(newIncome));
    return { expenses: payload.expenses.length, income: payload.income.length };
  },
};
