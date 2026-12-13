import type { ExpenseHeatmap, HeatDay, Overview, RecentTx } from '@/features/dashboard/api';

import { queryLedger } from './ledger';
import { getStore } from './store';
import type { DemoApi } from './types';

const pad = (n: number) => String(n).padStart(2, '0');
const isoLocal = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const dashboard: DemoApi['dashboard'] = {
  async fetchOverview(): Promise<Overview> {
    const { expenses, income } = getStore();
    const live = <T extends { deleted_at: string | null; amount_base: number }>(rows: T[]) =>
      rows.filter((r) => r.deleted_at === null);
    const sum = (rows: { amount_base: number }[]) => rows.reduce((a, r) => a + r.amount_base, 0);
    const balance = Math.round((sum(live(income)) - sum(live(expenses))) * 100) / 100;

    const recentExp = queryLedger(expenses, {}).slice(0, 6);
    const recentInc = queryLedger(income, {}).slice(0, 6);
    const recent: RecentTx[] = [
      ...recentExp.map((e) => ({
        id: e.id,
        kind: 'expense' as const,
        label: e.category?.name ?? e.notes ?? 'Expense',
        icon: e.category?.icon ?? null,
        color: e.category?.color ?? null,
        date: e.occurred_on,
        amountBase: e.amount_base,
      })),
      ...recentInc.map((i) => ({
        id: i.id,
        kind: 'income' as const,
        label: i.category?.name ?? 'Income',
        icon: i.category?.icon ?? null,
        color: i.category?.color ?? null,
        date: i.occurred_on,
        amountBase: i.amount_base,
      })),
    ]
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 6);

    return { balance, recent };
  },

  async fetchExpenseHeatmap(): Promise<ExpenseHeatmap> {
    const today = new Date();
    const end = isoLocal(today);
    const startDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 364);
    startDate.setDate(startDate.getDate() - startDate.getDay());
    const start = isoLocal(startDate);

    const totals = new Map<string, number>();
    for (const r of getStore().expenses) {
      if (r.deleted_at !== null || r.occurred_on < start || r.occurred_on > end) continue;
      totals.set(r.occurred_on, (totals.get(r.occurred_on) ?? 0) + r.amount_base);
    }

    const nonzero = [...totals.values()].sort((a, b) => a - b);
    const quantile = (p: number) =>
      nonzero.length ? nonzero[Math.min(nonzero.length - 1, Math.floor(p * nonzero.length))] : 0;
    const t1 = quantile(0.25);
    const t2 = quantile(0.5);
    const t3 = quantile(0.75);
    const levelFor = (v: number): HeatDay['level'] =>
      v <= 0 ? 0 : v <= t1 ? 1 : v <= t2 ? 2 : v <= t3 ? 3 : 4;

    const days: HeatDay[] = [];
    for (let cur = new Date(startDate); isoLocal(cur) <= end; cur.setDate(cur.getDate() + 1)) {
      const date = isoLocal(cur);
      const total = totals.get(date) ?? 0;
      days.push({ date, total, level: levelFor(total) });
    }

    return {
      days,
      start,
      end,
      total: nonzero.reduce((a, v) => a + v, 0),
      activeDays: nonzero.length,
      busiestDay: nonzero.length ? nonzero[nonzero.length - 1] : 0,
    };
  },
};
