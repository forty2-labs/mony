import type { CategoryInput } from '@/features/categories/api';
import type { CategoryRow } from '@/shared/types/database';

import { DEMO_USER_ID } from './demoMode';
import { applyPatch } from './patch';
import { clone, getStore, newId, nowIso } from './store';
import type { DemoApi } from './types';

/** Mirrors `unique (user_id, name, kind)`: Postgres 23505, exact (case-sensitive) comparison. */
function assertUnique(name: string, kind: string, exceptId?: string): void {
  if (getStore().categories.some((c) => c.id !== exceptId && c.name === name && c.kind === kind)) {
    throw Object.assign(
      new Error(
        'duplicate key value violates unique constraint "categories_user_id_name_kind_key"',
      ),
      { code: '23505' },
    );
  }
}

export const categories: DemoApi['categories'] = {
  async listCategories(includeArchived = false) {
    const rows = getStore().categories.filter((c) => includeArchived || !c.is_archived);
    return clone(rows).sort((a, b) => a.name.localeCompare(b.name));
  },

  async createCategory(input: CategoryInput): Promise<CategoryRow> {
    assertUnique(input.name, input.kind);
    const now = nowIso();
    const row: CategoryRow = {
      id: newId(),
      user_id: DEMO_USER_ID,
      name: input.name,
      kind: input.kind,
      color: input.color ?? null,
      icon: input.icon ?? null,
      is_archived: false,
      created_at: now,
      updated_at: now,
    };
    getStore().categories.push(row);
    return clone(row);
  },

  async updateCategory(id, patch) {
    const row = getStore().categories.find((c) => c.id === id);
    if (!row) throw new Error('Category not found');
    assertUnique(patch.name ?? row.name, patch.kind ?? row.kind, id);
    applyPatch(row, patch);
    row.updated_at = nowIso();
    return clone(row);
  },

  // Mirrors the FKs: expenses/income keep their rows with category_id set null; budgets cascade.
  async deleteCategory(id) {
    const s = getStore();
    s.categories = s.categories.filter((c) => c.id !== id);
    for (const r of [...s.expenses, ...s.income]) if (r.category_id === id) r.category_id = null;
    s.budgets = s.budgets.filter((b) => b.category_id !== id);
  },
};
