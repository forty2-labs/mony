import { beforeEach, describe, expect, it } from 'vitest';

import { budgets } from './budgets';
import { exitDemo } from './demoMode';
import { getStore } from './store';

const { copyBudgets, deleteBudget, listBudgets, spendByCategory, upsertBudget } = budgets;

beforeEach(() => exitDemo());

const exp = (category_id: string, amount_base: number, occurred_on: string, deleted = false) => {
  const s = getStore();
  s.expenses.push({
    ...s.expenses[0],
    id: crypto.randomUUID(),
    category_id,
    amount_base,
    occurred_on,
    deleted_at: deleted ? '2099-01-01T00:00:00Z' : null,
  });
};

describe('demo budgets', () => {
  it('upsert creates, then updates the same category and month', async () => {
    const cat = getStore().categories.find((c) => c.kind === 'expense')!;
    const a = await upsertBudget('2099-03', { category_id: cat.id, amount_base: 100 });
    expect(a.period_month).toBe('2099-03-01');
    const b = await upsertBudget('2099-03', { category_id: cat.id, amount_base: 150 });
    expect(b.id).toBe(a.id);
    const list = await listBudgets('2099-03');
    expect(list).toHaveLength(1);
    expect(list[0].amount_base).toBe(150);
  });

  it('listBudgets only returns the month asked for', async () => {
    const cat = getStore().categories.find((c) => c.kind === 'expense')!;
    await upsertBudget('2099-04', { category_id: cat.id, amount_base: 10 });
    expect(await listBudgets('2099-05')).toEqual([]);
  });

  it('deleteBudget removes it', async () => {
    const cat = getStore().categories.find((c) => c.kind === 'expense')!;
    const a = await upsertBudget('2099-06', { category_id: cat.id, amount_base: 10 });
    await deleteBudget(a.id);
    expect(await listBudgets('2099-06')).toEqual([]);
  });

  it('spendByCategory sums per category, ignoring deleted rows and other months', async () => {
    exp('c-x', 10.5, '2099-07-01');
    exp('c-x', 4.5, '2099-07-31');
    exp('c-x', 100, '2099-07-15', true);
    exp('c-x', 100, '2099-06-30');
    exp('c-x', 100, '2099-08-01');
    exp('c-y', 2, '2099-07-10');
    expect(await spendByCategory('2099-07')).toEqual({ 'c-x': 15, 'c-y': 2 });
  });

  it('spendByCategory skips uncategorised expenses', async () => {
    const s = getStore();
    s.expenses.push({
      ...s.expenses[0],
      id: 'nocat',
      category_id: null,
      amount_base: 5,
      occurred_on: '2099-09-02',
      deleted_at: null,
    });
    expect(await spendByCategory('2099-09')).toEqual({});
  });

  it('copyBudgets copies every budget, overwriting clashes, and returns the count', async () => {
    const cats = getStore().categories.filter((c) => c.kind === 'expense');
    await upsertBudget('2099-10', { category_id: cats[0].id, amount_base: 50 });
    await upsertBudget('2099-10', { category_id: cats[1].id, amount_base: 60 });
    await upsertBudget('2099-11', { category_id: cats[0].id, amount_base: 999 });
    expect(await copyBudgets('2099-10', '2099-11')).toBe(2);
    const list = await listBudgets('2099-11');
    expect(list).toHaveLength(2);
    expect(list.find((b) => b.category_id === cats[0].id)?.amount_base).toBe(50);
  });

  it('copyBudgets from an empty month returns 0', async () => {
    expect(await copyBudgets('2098-01', '2098-02')).toBe(0);
  });
});
