import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/shared/lib/supabase', () => ({
  supabase: new Proxy(
    {},
    {
      get() {
        throw new Error('network touched: supabase');
      },
    },
  ),
}));

import * as budgets from '@/features/budgets/api';
import * as categories from '@/features/categories/api';
import * as dashboard from '@/features/dashboard/api';
import * as expenses from '@/features/expenses/api';
import * as fx from '@/features/fx/fxService';
import * as importApi from '@/features/import/api';
import * as income from '@/features/income/api';
import * as loans from '@/features/loans/api';
import * as profile from '@/features/profile/api';
import * as reports from '@/features/reports/api';
import * as savings from '@/features/savings/api';
import * as account from '@/features/settings/accountData';
import * as subscriptions from '@/features/subscriptions/api';

import { enterDemo, exitDemo } from './demoMode';
import { demoApi } from './index';
import { isStub } from './stub';

const realFetch = globalThis.fetch;

beforeEach(() => {
  globalThis.fetch = (() => {
    throw new Error('network touched: fetch');
  }) as unknown as typeof fetch;
  enterDemo();
});
afterAll(() => {
  globalThis.fetch = realFetch;
  exitDemo();
});

const month = '2025-01';
const expenseInput = {
  category_id: null,
  amount_original: 5,
  currency_original: 'GBP',
  exchange_rate: 1,
  amount_base: 5,
  occurred_on: '2025-01-05',
  notes: 'x',
} as never;
const incomeInput = { ...(expenseInput as object), source: 'salary' } as never;

describe('demo mode never touches the network', () => {
  it('no stub remains in demoApi', () => {
    expect(Object.values(demoApi).flatMap(Object.values).some(isStub)).toBe(false);
  });

  it('every delegated function runs through the real module without network access', async () => {
    const s = (await import('./store')).getStore();
    const cat = s.categories.find((c) => c.kind === 'expense')!;
    const exp = s.expenses[0];
    const inc = s.income[0];
    const goal = s.goals[0];
    const loan = s.loans[0];
    const sub = s.subscriptions[0];
    const calls: [string, () => Promise<unknown>][] = [
      ['budgets.listBudgets', () => budgets.listBudgets(month)],
      ['budgets.spendByCategory', () => budgets.spendByCategory(month)],
      [
        'budgets.upsertBudget',
        () => budgets.upsertBudget(month, { category_id: cat.id, amount_base: 50 }),
      ],
      ['budgets.copyBudgets', () => budgets.copyBudgets('2024-12', month)],
      ['budgets.deleteBudget', () => budgets.deleteBudget(s.budgets[0].id)],
      ['categories.listCategories', () => categories.listCategories()],
      [
        'categories.createCategory',
        () =>
          categories.createCategory({
            name: 'Zed',
            kind: 'expense',
            color: null,
            icon: null,
          } as never),
      ],
      ['categories.updateCategory', () => categories.updateCategory(cat.id, { name: 'Renamed' })],
      ['categories.deleteCategory', () => categories.deleteCategory(cat.id)],
      ['dashboard.fetchOverview', () => dashboard.fetchOverview()],
      ['dashboard.fetchExpenseHeatmap', () => dashboard.fetchExpenseHeatmap()],
      ['expenses.listExpenses', () => expenses.listExpenses({} as never)],
      ['expenses.createExpense', () => expenses.createExpense(expenseInput)],
      ['expenses.updateExpense', () => expenses.updateExpense(exp.id, { notes: 'y' })],
      ['expenses.deleteExpense', () => expenses.deleteExpense(exp.id)],
      ['import.bulkImport', () => importApi.bulkImport({ expenses: [], income: [] })],
      ['income.listIncome', () => income.listIncome({} as never)],
      ['income.createIncome', () => income.createIncome(incomeInput)],
      ['income.updateIncome', () => income.updateIncome(inc.id, { notes: 'y' })],
      ['income.deleteIncome', () => income.deleteIncome(inc.id)],
      ['loans.listLoans', () => loans.listLoans()],
      ['loans.createLoan', () => loans.createLoan({} as never)],
      ['loans.updateLoan', () => loans.updateLoan(loan.id, { notes: 'y' } as never)],
      ['loans.recordRepayment', () => loans.recordRepayment(loan.id, 1)],
      ['loans.deleteLoan', () => loans.deleteLoan(loan.id)],
      ['profile.getProfile', () => profile.getProfile()],
      ['profile.updateProfile', () => profile.updateProfile(s.profile.id, { display_name: 'Z' })],
      ['reports.fetchReport', () => reports.fetchReport({ key: 'this_month' } as never)],
      ['savings.listGoals', () => savings.listGoals()],
      ['savings.createGoal', () => savings.createGoal({} as never)],
      ['savings.updateGoal', () => savings.updateGoal(goal.id, { name: 'G' } as never)],
      ['savings.contribute', () => savings.contribute(goal.id, 1)],
      ['savings.deleteGoal', () => savings.deleteGoal(goal.id)],
      ['subscriptions.listSubscriptions', () => subscriptions.listSubscriptions()],
      ['subscriptions.createSubscription', () => subscriptions.createSubscription({} as never)],
      [
        'subscriptions.updateSubscription',
        () => subscriptions.updateSubscription(sub.id, { name: 'S' }),
      ],
      ['subscriptions.deleteSubscription', () => subscriptions.deleteSubscription(sub.id)],
      ['fx.fetchRateToBase', () => fx.fetchRateToBase('EUR', '2025-01-01')],
      ['account.exportAllData', () => account.exportAllData()],
      ['account.deleteAccount', () => account.deleteAccount('a@b.c')],
    ];
    for (const [name, call] of calls) {
      try {
        await call();
      } catch (e) {
        expect((e as Error).message, `${name} touched the network`).not.toMatch(/network touched/);
      }
    }
    // Every DemoApi function must be covered above.
    const covered = new Set(calls.map(([n]) => n));
    const missing = Object.entries(demoApi).flatMap(([k, fns]) =>
      Object.keys(fns)
        .map((f) => `${k}.${f}`)
        .filter((n) => !covered.has(n)),
    );
    expect(missing).toEqual([]);
  });
});
