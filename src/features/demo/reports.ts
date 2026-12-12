import { buildReport, type ReportRow, resolveRange } from '@/features/reports/report';

import { queryLedger } from './ledger';
import { getStore } from './store';
import type { DemoApi } from './types';

export const reports: DemoApi['reports'] = {
  async fetchReport(selection) {
    const range = resolveRange(selection);
    const { expenses, income } = getStore();
    const rowsIn = (rows: typeof expenses | typeof income, from: string, to: string) =>
      queryLedger(rows, { from, to });
    const toReportRows = (rows: ReturnType<typeof rowsIn>): ReportRow[] => rows;
    const sumBase = (rows: { amount_base: number }[]) =>
      rows.reduce((a, r) => a + Number(r.amount_base), 0);

    const prev = range.prev
      ? {
          totalIncome: sumBase(rowsIn(income, range.prev.from, range.prev.to)),
          totalExpenses: sumBase(rowsIn(expenses, range.prev.from, range.prev.to)),
        }
      : undefined;

    return buildReport(
      range,
      toReportRows(rowsIn(expenses, range.from, range.to)),
      toReportRows(rowsIn(income, range.from, range.to)),
      prev,
    );
  },
};
