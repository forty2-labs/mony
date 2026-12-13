import { beforeEach, describe, expect, it } from 'vitest';

import { categories } from './categories';
import { exitDemo } from './demoMode';
import { expenses } from './expenses';
import { getStore } from './store';

const { createCategory, deleteCategory, listCategories, updateCategory } = categories;

const { createExpense } = expenses;

beforeEach(() => exitDemo());

describe('demo categories', () => {
  it('creates a category that is listed, sorted by name', async () => {
    const c = await createCategory({
      name: 'AAA first',
      kind: 'expense',
      color: '#fff',
      icon: 'x',
    });
    expect(c.user_id).toBeTruthy();
    expect(c.is_archived).toBe(false);
    const list = await listCategories();
    expect(list[0].id).toBe(c.id);
    const names = list.map((x) => x.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it('excludes archived unless asked', async () => {
    const c = await createCategory({ name: 'Old', kind: 'expense' });
    await updateCategory(c.id, { is_archived: true });
    expect((await listCategories(false)).some((x) => x.id === c.id)).toBe(false);
    expect((await listCategories(true)).some((x) => x.id === c.id)).toBe(true);
  });

  it('updates with a patch', async () => {
    const c = await createCategory({ name: 'Before', kind: 'income' });
    const u = await updateCategory(c.id, { name: 'After' });
    expect(u.name).toBe('After');
    expect((await listCategories()).find((x) => x.id === c.id)?.name).toBe('After');
  });

  it('rejects updating a missing category', async () => {
    await expect(updateCategory('nope', { name: 'x' })).rejects.toThrow();
  });

  it('delete removes it, nulls references and cascades budgets', async () => {
    const s = getStore();
    const c = await createCategory({ name: 'Doomed', kind: 'expense' });
    const e = await createExpense({
      category_id: c.id,
      amount_original: 1,
      currency_original: 'GBP',
      exchange_rate: 1,
      amount_base: 1,
      occurred_on: '2026-01-01',
      notes: null,
    });
    s.budgets.push({ ...s.budgets[0], id: 'b-doomed', category_id: c.id });
    const before = s.budgets.length;
    await deleteCategory(c.id);
    expect((await listCategories(true)).some((x) => x.id === c.id)).toBe(false);
    expect(s.expenses.find((x) => x.id === e.id)?.category_id).toBeNull();
    expect(s.budgets.length).toBe(before - 1);
  });

  const DUP = /duplicate key value violates unique constraint "categories_user_id_name_kind_key"/;

  it('rejects a duplicate name and kind on create, allows another kind', async () => {
    await createCategory({ name: 'Dupe', kind: 'expense' });
    const err = await createCategory({ name: 'Dupe', kind: 'expense' }).catch((e) => e);
    expect(err).toBeInstanceOf(Error);
    expect(err.message).toMatch(DUP);
    expect(err.code).toBe('23505');
    await expect(createCategory({ name: 'Dupe', kind: 'income' })).resolves.toBeTruthy();
    await expect(createCategory({ name: 'dupe', kind: 'expense' })).resolves.toBeTruthy();
  });

  it('rejects a duplicate rename or kind change, but not a no-op self update', async () => {
    const a = await createCategory({ name: 'RenA', kind: 'expense' });
    const b = await createCategory({ name: 'RenB', kind: 'expense' });
    await expect(updateCategory(b.id, { name: 'RenA' })).rejects.toThrow(DUP);
    await createCategory({ name: 'RenB', kind: 'income' });
    await expect(updateCategory(a.id, { name: 'RenB', kind: 'income' })).rejects.toThrow(DUP);
    await expect(updateCategory(a.id, { name: 'RenA', color: '#000' })).resolves.toBeTruthy();
  });

  it('ignores undefined patch keys', async () => {
    const c = await createCategory({ name: 'Keep', kind: 'expense', color: '#123' });
    const u = await updateCategory(c.id, { color: undefined, name: 'Kept' });
    expect(u.color).toBe('#123');
    expect(u.name).toBe('Kept');
  });
});
