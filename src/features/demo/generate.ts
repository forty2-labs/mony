import { generateSampleYear } from '@/features/landing/sampleData';
import type {
  BudgetRow,
  CategoryRow,
  ExpenseRow,
  IncomeRow,
  IncomeSource,
  LoanRow,
  ProfileRow,
  SavingsGoalRow,
  SubscriptionRow,
} from '@/shared/types/database';

import { DEMO_USER_ID } from './demoMode';

export interface DemoData {
  profile: ProfileRow;
  categories: CategoryRow[];
  expenses: ExpenseRow[];
  income: IncomeRow[];
  budgets: BudgetRow[];
  goals: SavingsGoalRow[];
  loans: LoanRow[];
  subscriptions: SubscriptionRow[];
}

/** Mirrors the defaults seeded by supabase/migrations/0002_seed_default_categories.sql. */
const CATEGORY_SEED: [string, CategoryRow['kind'], string, string][] = [
  ['Groceries', 'expense', '#34A368', 'cart'],
  ['Dining', 'expense', '#E8A23A', 'utensils'],
  ['Entertainment', 'expense', '#FF375F', 'film'],
  ['Shopping', 'expense', '#FF9F0A', 'bag'],
  ['Transport', 'expense', '#0A84FF', 'car'],
  ['Travel', 'expense', '#64D2FF', 'plane'],
  ['Housing', 'expense', '#8A7B66', 'home'],
  ['Utilities', 'expense', '#5E5CE6', 'bolt'],
  ['Health', 'expense', '#30D158', 'activity'],
  ['Personal Care', 'expense', '#FF66B2', 'sparkles'],
  ['Charity', 'expense', '#FF3B30', 'hand-heart'],
  ['Remittance', 'expense', '#00B8D9', 'send'],
  ['Other', 'expense', '#98989D', 'ellipsis'],
  ['Salary', 'income', '#34A368', 'wallet'],
  ['Freelance', 'income', '#0A84FF', 'laptop'],
  ['Investments', 'income', '#5E5CE6', 'trending-up'],
  ['Other Income', 'income', '#98989D', 'ellipsis'],
];

const BUDGETED = [
  'Groceries',
  'Dining',
  'Entertainment',
  'Shopping',
  'Transport',
  'Utilities',
  'Housing',
  'Personal Care',
];

const SOURCE_BY_CATEGORY: Record<string, IncomeSource> = {
  Salary: 'salary',
  Freelance: 'freelance',
  Investments: 'interest',
};

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const round2 = (n: number) => Math.round(n * 100) / 100;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** A fictional account: same `today`, same data (ids included). */
export function generateDemoData(today: Date): DemoData {
  let counter = 0;
  const nextId = () => `00000000-0000-4000-9000-${(++counter).toString(16).padStart(12, '0')}`;
  // Stamped in the past so anything a visitor creates sorts above the seed.
  const stamp = `${iso(addDays(today, -1))}T09:00:00.000Z`;
  const todayIso = iso(today);
  const ledgerStamp = (day: string) => `${day}T${day >= todayIso ? '00' : '09'}:00:00.000Z`;
  const base = { user_id: DEMO_USER_ID };

  const profile: ProfileRow = {
    id: DEMO_USER_ID,
    display_name: 'Alex',
    base_currency: 'GBP',
    inactivity_timeout_minutes: 30,
    internal_transfer_names: ['Alex Morgan'],
    created_at: stamp,
    updated_at: stamp,
  };

  const categories: CategoryRow[] = CATEGORY_SEED.map(([name, kind, color, icon]) => ({
    id: nextId(),
    ...base,
    name,
    kind,
    color,
    icon,
    is_archived: false,
    created_at: stamp,
    updated_at: stamp,
  }));
  const catId = (name: string, kind: CategoryRow['kind']) =>
    categories.find((c) => c.name === name && c.kind === kind)!.id;

  // Two years, so the dashboard has a previous year to compare against.
  const sample = generateSampleYear(today, 24);
  // Salary lands on the 25th, so early in a month there'd be no income yet: add one invoice
  // paid on the 1st so the current month is never empty.
  const thisMonthPrefix = iso(today).slice(0, 7);
  if (!sample.income.some((r) => r.occurred_on.startsWith(thisMonthPrefix))) {
    sample.income.push({
      id: 'demo-invoice',
      amount_base: 620,
      amount_original: 620,
      currency_original: 'GBP',
      exchange_rate: 1,
      occurred_on: `${thisMonthPrefix}-01`,
      notes: 'Design invoice',
      category: { name: 'Freelance', color: '#0A84FF', icon: 'laptop' },
    });
  }
  const expenses: ExpenseRow[] = sample.expenses.map((r) => ({
    id: nextId(),
    ...base,
    category_id: catId(r.category!.name, 'expense'),
    amount_original: r.amount_original,
    currency_original: r.currency_original,
    exchange_rate: r.exchange_rate,
    amount_base: r.amount_base,
    occurred_on: r.occurred_on,
    notes: r.notes,
    created_at: ledgerStamp(r.occurred_on),
    updated_at: ledgerStamp(r.occurred_on),
    deleted_at: null,
  }));
  const income: IncomeRow[] = sample.income.map((r) => ({
    id: nextId(),
    ...base,
    category_id: catId(r.category!.name, 'income'),
    source: SOURCE_BY_CATEGORY[r.category!.name] ?? 'other',
    amount_original: r.amount_original,
    currency_original: r.currency_original,
    exchange_rate: r.exchange_rate,
    amount_base: r.amount_base,
    occurred_on: r.occurred_on,
    notes: r.notes,
    created_at: ledgerStamp(r.occurred_on),
    updated_at: ledgerStamp(r.occurred_on),
    deleted_at: null,
  }));

  // Budgets for this and last month, sized from last month's full spend so the page looks
  // realistic: most sit comfortably under budget, a couple run close.
  const monthKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const spend = (month: string, categoryId: string) =>
    expenses
      .filter((e) => e.category_id === categoryId && e.occurred_on.startsWith(month))
      .reduce((a, e) => a + e.amount_base, 0);
  const budgets: BudgetRow[] = [];
  for (const month of [lastMonth, thisMonth]) {
    BUDGETED.forEach((name, i) => {
      const id = catId(name, 'expense');
      const reference = spend(monthKey(lastMonth), id);
      if (reference <= 0 || spend(monthKey(month), id) <= 0) return;
      const factor = i % 3 === 2 ? 1.02 : 1.2;
      budgets.push({
        id: nextId(),
        ...base,
        category_id: id,
        period_month: `${monthKey(month)}-01`,
        amount_base: Math.ceil((reference * factor) / 10) * 10,
        created_at: stamp,
        updated_at: stamp,
      });
    });
  }

  const goalDefs: [string, number, number, Date | null][] = [
    ['Emergency fund', 6000, 3850, new Date(today.getFullYear() + 1, today.getMonth(), 1)],
    ['Summer holiday', 1800, 1800, addDays(today, -20)],
    ['New laptop', 1500, 420, addDays(today, 150)],
  ];
  const goals: SavingsGoalRow[] = goalDefs.map(([name, target, current, deadline]) => ({
    id: nextId(),
    ...base,
    name,
    target_amount_base: target,
    current_amount_base: current,
    deadline: deadline ? iso(deadline) : null,
    created_at: stamp,
    updated_at: stamp,
  }));

  // The schema only models money lent out (no borrowed direction), so all three are lent.
  const loanDefs: [string, number, number, LoanRow['status'], number | null, string | null][] = [
    ['Sam', 400, 150, 'partially_repaid', 60, 'Deposit for flat'],
    ['Priya', 250, 0, 'outstanding', 30, 'Concert tickets'],
    ['Jordan', 120, 120, 'repaid', null, 'Birthday dinner'],
  ];
  const loans: LoanRow[] = loanDefs.map(([person, amount, repaid, status, due, notes]) => ({
    id: nextId(),
    ...base,
    person_name: person,
    amount_original: amount,
    currency_original: 'GBP',
    exchange_rate: 1,
    amount_base: amount,
    amount_repaid_base: repaid,
    expected_return_date: due === null ? null : iso(addDays(today, due)),
    status,
    notes,
    created_at: stamp,
    updated_at: stamp,
  }));

  const subDefs: [string, number, SubscriptionRow['billing_cycle'], number, boolean][] = [
    ['Netflix', 10.99, 'monthly', 6, true],
    ['Spotify', 11.99, 'monthly', 12, true],
    ['Gym membership', 34.5, 'monthly', 3, true],
    ['iCloud storage', 2.99, 'monthly', 19, true],
    ['Amazon Prime', 95, 'yearly', 140, true],
    ['Old magazine', 7.5, 'monthly', 25, false],
  ];
  const subscriptions: SubscriptionRow[] = subDefs.map(([name, cost, cycle, due, active]) => ({
    id: nextId(),
    ...base,
    name,
    cost_original: cost,
    currency_original: 'GBP',
    exchange_rate: 1,
    cost_base: round2(cost),
    billing_cycle: cycle,
    next_payment_date: iso(addDays(today, due)),
    is_active: active,
    created_at: stamp,
    updated_at: stamp,
  }));

  return { profile, categories, expenses, income, budgets, goals, loans, subscriptions };
}
