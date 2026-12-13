import { beforeEach, describe, expect, it } from 'vitest';

import { buildReport, type ReportRow, resolveRange } from '@/features/reports/report';

import { exitDemo } from './demoMode';
import { reports } from './reports';
import { getStore } from './store';

beforeEach(() => exitDemo());

describe('demo reports', () => {
  it('totals equal buildReport over the store rows', async () => {
    const s = getStore();
    const range = resolveRange({ key: 'custom', from: '2000-01-01', to: '2999-12-31' });
    const rep = await reports.fetchReport({ key: 'custom', from: '2000-01-01', to: '2999-12-31' });
    const live = (rows: { deleted_at: string | null; amount_base: number }[]) =>
      rows.filter((r) => r.deleted_at === null);
    const sum = (rows: { amount_base: number }[]) => rows.reduce((a, r) => a + r.amount_base, 0);
    expect(rep.totalExpenses).toBeCloseTo(sum(live(s.expenses)), 2);
    expect(rep.totalIncome).toBeCloseTo(sum(live(s.income)), 2);
    const toRow = (r: (typeof s.expenses)[number]): ReportRow => ({
      ...r,
      category: null,
    });
    const direct = buildReport(
      range,
      s.expenses.filter((r) => !r.deleted_at).map(toRow),
      [],
      undefined,
    );
    expect(direct.totalExpenses).toBeCloseTo(rep.totalExpenses, 2);
  });

  it('excludes deleted rows and rows outside the range', async () => {
    const s = getStore();
    s.expenses[0].deleted_at = '2020-01-01T00:00:00Z';
    const before = (
      await reports.fetchReport({ key: 'custom', from: '2000-01-01', to: '2999-12-31' })
    ).totalExpenses;
    s.expenses[0].deleted_at = null;
    const after = (
      await reports.fetchReport({ key: 'custom', from: '2000-01-01', to: '2999-12-31' })
    ).totalExpenses;
    expect(after - before).toBeCloseTo(s.expenses[0].amount_base, 2);
    const none = await reports.fetchReport({ key: 'custom', from: '1990-01-01', to: '1990-01-02' });
    expect(none.totalExpenses).toBe(0);
  });
});
