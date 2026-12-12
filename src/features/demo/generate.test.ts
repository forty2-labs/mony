import { describe, expect, it } from 'vitest';

import { generateDemoData } from './generate';

const TODAY = new Date(2026, 10, 22);
const round2 = (n: number) => Math.round(n * 100) / 100;
const decimals2 = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;

describe('generateDemoData', () => {
  const data = generateDemoData(TODAY);

  it('never stamps rows after the start of today, so new rows sort above them', () => {
    const limit = '2026-11-22T00:00:00.000Z';
    const stamps = [
      data.profile,
      ...data.categories,
      ...data.expenses,
      ...data.income,
      ...data.budgets,
      ...data.goals,
      ...data.loans,
      ...data.subscriptions,
    ].flatMap((r) => [r.created_at, r.updated_at]);
    for (const s of stamps) expect(s <= limit, s).toBe(true);
  });

  it('is deterministic', () => {
    expect(generateDemoData(new Date(2026, 10, 22))).toEqual(data);
  });

  it('fills every table, with valid statuses and cycles', () => {
    expect(data.profile.id).toBeTruthy();
    for (const k of [
      'categories',
      'expenses',
      'income',
      'budgets',
      'goals',
      'loans',
      'subscriptions',
    ] as const)
      expect(data[k].length, k).toBeGreaterThan(0);
    expect(data.goals).toHaveLength(3);
    expect(data.goals.some((g) => g.current_amount_base >= g.target_amount_base)).toBe(true);
    expect(data.loans).toHaveLength(3);
    expect(data.loans.some((l) => l.status === 'partially_repaid')).toBe(true);
    expect(data.loans.every((l) => l.amount_repaid_base <= l.amount_base)).toBe(true);
    expect(data.subscriptions).toHaveLength(6);
    expect(data.subscriptions.filter((s) => !s.is_active)).toHaveLength(1);
  });

  it('has current-month rows and none after today', () => {
    for (const rows of [data.expenses, data.income]) {
      expect(rows.some((r) => r.occurred_on.startsWith('2026-11'))).toBe(true);
      expect(rows.every((r) => r.occurred_on <= '2026-11-22')).toBe(true);
    }
  });

  it('uses the demo user, no soft-deletes and unique ids', () => {
    const all = [
      ...data.categories,
      ...data.expenses,
      ...data.income,
      ...data.budgets,
      ...data.goals,
      ...data.loans,
      ...data.subscriptions,
    ];
    expect(new Set(all.map((r) => r.id)).size).toBe(all.length);
    expect(all.every((r) => r.user_id === data.profile.id)).toBe(true);
    for (const r of [...data.expenses, ...data.income]) expect(r.deleted_at).toBeNull();
  });

  it('points category_id at a category of the matching kind', () => {
    const kind = new Map(data.categories.map((c) => [c.id, c.kind]));
    for (const e of data.expenses) expect(kind.get(e.category_id!)).toBe('expense');
    for (const i of data.income) expect(kind.get(i.category_id!)).toBe('income');
    for (const b of data.budgets) expect(kind.get(b.category_id!)).toBe('expense');
  });

  it('budgets cover about 8 categories that have spending that month', () => {
    const months = new Set(data.budgets.map((b) => b.period_month));
    expect([...months].sort()).toEqual(['2026-10-01', '2026-11-01']);
    for (const b of data.budgets) {
      const month = b.period_month.slice(0, 7);
      expect(
        data.expenses.some(
          (e) => e.category_id === b.category_id && e.occurred_on.startsWith(month),
        ),
      ).toBe(true);
    }
    expect(
      data.budgets.filter((b) => b.period_month === '2026-11-01').length,
    ).toBeGreaterThanOrEqual(7);
  });

  it('keeps money at 2 decimals and amount_base frozen from the rate', () => {
    for (const r of [...data.expenses, ...data.income]) {
      expect(decimals2(r.amount_original)).toBe(true);
      expect(decimals2(r.amount_base)).toBe(true);
      expect(r.amount_base).toBe(round2(r.amount_original * r.exchange_rate));
    }
    for (const b of data.budgets) expect(decimals2(b.amount_base)).toBe(true);
  });

  it('marks the demo user as a transfer name', () => {
    expect(data.profile.internal_transfer_names).toEqual(['Alex Morgan']);
  });

  it('does not add the fallback invoice once salary has landed', () => {
    const late = generateDemoData(new Date(2026, 10, 26));
    const nov = late.income.filter((r) => r.occurred_on.startsWith('2026-11'));
    expect(nov.length).toBeGreaterThan(0);
    expect(nov.some((r) => r.notes === 'Monthly salary')).toBe(true);
    expect(late.income.filter((r) => r.notes === 'Design invoice')).toHaveLength(0);
  });

  it('dates nothing after today on the 1st of a month', () => {
    const first = generateDemoData(new Date(2026, 10, 1));
    for (const r of [...first.expenses, ...first.income])
      expect(r.occurred_on <= '2026-11-01').toBe(true);
    expect(first.income.some((r) => r.occurred_on.startsWith('2026-11'))).toBe(true);
  });
});
