import type { CategoryRow } from '@/shared/types/database';

import { getStore } from './store';

interface LedgerRow {
  id: string;
  category_id: string | null;
  currency_original: string;
  amount_base: number;
  occurred_on: string;
  created_at: string;
  notes: string | null;
  deleted_at: string | null;
}

export interface LedgerFilters {
  search?: string;
  categoryId?: string | null;
  currency?: string | null;
  from?: string | null;
  to?: string | null;
  minAmount?: number | null;
  maxAmount?: number | null;
  sort?: 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc';
}

const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Shared by expenses and income: same filters and ordering as the real queries, plus category join. */
export function queryLedger<T extends LedgerRow>(rows: T[], filters: LedgerFilters) {
  const f = filters;
  const search = f.search?.toLowerCase();
  const out = rows.filter(
    (r) =>
      r.deleted_at === null &&
      (!f.categoryId || r.category_id === f.categoryId) &&
      (!f.currency || r.currency_original === f.currency) &&
      (!f.from || r.occurred_on >= f.from) &&
      (!f.to || r.occurred_on <= f.to) &&
      (f.minAmount == null || r.amount_base >= f.minAmount) &&
      (f.maxAmount == null || r.amount_base <= f.maxAmount) &&
      (!search || (r.notes ?? '').toLowerCase().includes(search)),
  );

  const byId = (a: T, b: T) => cmp(a.id, b.id);
  const sorters: Record<NonNullable<LedgerFilters['sort']>, (a: T, b: T) => number> = {
    date_asc: (a, b) => cmp(a.occurred_on, b.occurred_on) || byId(a, b),
    amount_desc: (a, b) => b.amount_base - a.amount_base || byId(a, b),
    amount_asc: (a, b) => a.amount_base - b.amount_base || byId(a, b),
    date_desc: (a, b) =>
      cmp(b.occurred_on, a.occurred_on) || cmp(b.created_at, a.created_at) || byId(a, b),
  };
  out.sort(sorters[f.sort ?? 'date_desc']);

  const cats = new Map<string, CategoryRow>(getStore().categories.map((c) => [c.id, c]));
  return out.map((r) => {
    const c = r.category_id ? cats.get(r.category_id) : undefined;
    return {
      ...r,
      category: c ? { id: c.id, name: c.name, color: c.color, icon: c.icon } : null,
    };
  });
}
