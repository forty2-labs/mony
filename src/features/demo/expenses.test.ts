import { beforeEach, describe, expect, it } from 'vitest';

import { exitDemo } from './demoMode';
import { expenses } from './expenses';
import { getStore } from './store';

const { createExpense, deleteExpense, listExpenses, updateExpense } = expenses;

beforeEach(() => exitDemo());

const base = {
  currency_original: 'GBP',
  exchange_rate: 1,
  notes: null as string | null,
};

describe('demo expenses', () => {
  it('create lists the row with its category ref', async () => {
    const cat = getStore().categories.find((c) => c.kind === 'expense')!;
    const e = await createExpense({
      ...base,
      category_id: cat.id,
      amount_original: 12.5,
      amount_base: 12.5,
      occurred_on: '2099-01-01',
      notes: 'zzz-unique',
    });
    expect(e.deleted_at).toBeNull();
    const [row] = await listExpenses({ search: 'ZZZ-UNIQUE' });
    expect(row.id).toBe(e.id);
    expect(row.category).toEqual({
      id: cat.id,
      name: cat.name,
      color: cat.color,
      icon: cat.icon,
    });
  });

  it('update patches the row', async () => {
    const e = await createExpense({
      ...base,
      category_id: null,
      amount_original: 1,
      amount_base: 1,
      occurred_on: '2099-01-02',
    });
    await updateExpense(e.id, { amount_base: 9, notes: 'changed' });
    const row = (await listExpenses({ from: '2099-01-02', to: '2099-01-02' }))[0];
    expect(row.amount_base).toBe(9);
    expect(row.notes).toBe('changed');
    expect(row.category).toBeNull();
  });

  it('delete soft deletes', async () => {
    const e = await createExpense({
      ...base,
      category_id: null,
      amount_original: 1,
      amount_base: 1,
      occurred_on: '2099-01-03',
    });
    await deleteExpense(e.id);
    expect((await listExpenses({ from: '2099-01-03' })).length).toBe(0);
    expect(getStore().expenses.find((x) => x.id === e.id)?.deleted_at).toBeTruthy();
  });

  it('filters by range, category, currency, amount and search', async () => {
    const [c1, c2] = getStore().categories.filter((c) => c.kind === 'expense');
    const mk = (category_id: string, occurred_on: string, amount: number, currency = 'GBP') =>
      createExpense({
        ...base,
        category_id,
        currency_original: currency,
        amount_original: amount,
        amount_base: amount,
        occurred_on,
        notes: `Tesco ${amount}`,
      });
    const a = await mk(c1.id, '2098-05-01', 10);
    const b = await mk(c2.id, '2098-05-02', 20, 'EUR');
    const c = await mk(c1.id, '2098-05-03', 30);
    const range = { from: '2098-05-01', to: '2098-05-03' };
    const ids = async (f: object) => (await listExpenses({ ...range, ...f })).map((r) => r.id);

    expect(await ids({})).toEqual([c.id, b.id, a.id]);
    expect(await ids({ sort: 'date_asc' })).toEqual([a.id, b.id, c.id]);
    expect(await ids({ sort: 'amount_desc' })).toEqual([c.id, b.id, a.id]);
    expect(await ids({ sort: 'amount_asc' })).toEqual([a.id, b.id, c.id]);
    expect(await ids({ from: '2098-05-02', to: '2098-05-02' })).toEqual([b.id]);
    expect(await ids({ categoryId: c1.id })).toEqual([c.id, a.id]);
    expect(await ids({ currency: 'EUR' })).toEqual([b.id]);
    expect(await ids({ minAmount: 15, maxAmount: 25 })).toEqual([b.id]);
    expect(await ids({ search: 'tesco 30' })).toEqual([c.id]);
  });

  it('orders same-day rows newest created first', async () => {
    const mk = () =>
      createExpense({
        ...base,
        category_id: null,
        amount_original: 1,
        amount_base: 1,
        occurred_on: '2097-01-01',
      });
    const first = await mk();
    await new Promise((r) => setTimeout(r, 5));
    const second = await mk();
    const ids = (await listExpenses({ from: '2097-01-01' })).map((r) => r.id);
    expect(ids).toEqual([second.id, first.id]);
  });

  it('returns copies, not store references', async () => {
    const [row] = await listExpenses();
    row.notes = 'mutated';
    expect(getStore().expenses.find((x) => x.id === row.id)?.notes).not.toBe('mutated');
  });

  it('ignores undefined patch keys', async () => {
    const e = await createExpense({
      ...base,
      category_id: null,
      amount_original: 3,
      amount_base: 3,
      occurred_on: '2096-02-02',
      notes: 'keep me',
    });
    const u = await updateExpense(e.id, { notes: undefined, amount_base: 4 });
    expect(u.notes).toBe('keep me');
    expect(u.amount_base).toBe(4);
  });
});
