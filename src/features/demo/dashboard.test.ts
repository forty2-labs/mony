import { beforeEach, describe, expect, it } from 'vitest';

import type { ExpenseRow, IncomeRow } from '@/shared/types/database';

import { dashboard } from './dashboard';
import { exitDemo } from './demoMode';
import { getStore } from './store';

const { fetchExpenseHeatmap, fetchOverview } = dashboard;

beforeEach(() => exitDemo());

const today = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

function handBuilt() {
  const s = getStore();
  const cat = s.categories.find((c) => c.kind === 'expense')!;
  const exp = (id: string, amount: number, deleted: string | null) =>
    ({
      ...s.expenses[0],
      id,
      category_id: cat.id,
      amount_base: amount,
      occurred_on: today(),
      notes: null,
      deleted_at: deleted,
      created_at: '2020-01-01T00:00:00Z',
    }) as ExpenseRow;
  const inc = (id: string, amount: number) =>
    ({
      ...s.income[0],
      id,
      category_id: null,
      amount_base: amount,
      occurred_on: today(),
      deleted_at: null,
    }) as IncomeRow;
  s.expenses = [exp('e1', 30, null), exp('e2', 999, '2020-01-02T00:00:00Z')];
  s.income = [inc('i1', 100), inc('i2', 50)];
  return cat;
}

describe('demo dashboard', () => {
  it('balance is income minus non-deleted expenses', async () => {
    handBuilt();
    const o = await fetchOverview();
    expect(o.balance).toBe(120);
    expect(o.recent).toHaveLength(3);
    expect(o.recent.find((r) => r.id === 'e2')).toBeUndefined();
    const e = o.recent.find((r) => r.id === 'e1')!;
    expect(e).toMatchObject({ kind: 'expense', amountBase: 30, date: today() });
    expect(o.recent.find((r) => r.id === 'i1')).toMatchObject({ label: 'Income', icon: null });
  });

  it('recent is capped at 6 and newest first', async () => {
    const o = await fetchOverview();
    expect(o.recent.length).toBeLessThanOrEqual(6);
    const dates = o.recent.map((r) => r.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('heatmap excludes deleted rows and aligns to a Sunday ending today', async () => {
    handBuilt();
    const h = await fetchExpenseHeatmap();
    expect(h.total).toBe(30);
    expect(h.activeDays).toBe(1);
    expect(h.busiestDay).toBe(30);
    expect(h.end).toBe(today());
    expect(h.days[h.days.length - 1].date).toBe(today());
    expect(new Date(`${h.start}T00:00:00`).getDay()).toBe(0);
    expect(h.days[0].date).toBe(h.start);
    expect(h.days.find((d) => d.date === today())).toMatchObject({ total: 30, level: 1 });
  });
});
