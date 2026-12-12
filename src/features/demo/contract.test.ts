import { describe, expect, it } from 'vitest';

import { demoApi } from './index';
import { isStub, stub } from './stub';
import { PURE_EXPORTS } from './types';

const loaders: Record<keyof typeof demoApi, () => Promise<Record<string, unknown>>> = {
  budgets: () => import('@/features/budgets/api'),
  categories: () => import('@/features/categories/api'),
  dashboard: () => import('@/features/dashboard/api'),
  expenses: () => import('@/features/expenses/api'),
  import: () => import('@/features/import/api'),
  income: () => import('@/features/income/api'),
  loans: () => import('@/features/loans/api'),
  profile: () => import('@/features/profile/api'),
  reports: () => import('@/features/reports/api'),
  savings: () => import('@/features/savings/api'),
  subscriptions: () => import('@/features/subscriptions/api'),
  fx: () => import('@/features/fx/fxService'),
  account: () => import('@/features/settings/accountData'),
};

const apiFiles = Object.keys(import.meta.glob('/src/features/*/api.ts'));
const rawSources = import.meta.glob(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

/** Files allowed to import the Supabase client directly. Everything else must go through an api module. */
const SUPABASE_IMPORTERS = new Set([
  '/src/shared/lib/supabase.ts',
  // Data modules, each begins with a demo hand-off (see delegate.ts).
  '/src/features/budgets/api.ts',
  '/src/features/categories/api.ts',
  '/src/features/dashboard/api.ts',
  '/src/features/expenses/api.ts',
  '/src/features/fx/fxService.ts',
  '/src/features/import/api.ts',
  '/src/features/income/api.ts',
  '/src/features/loans/api.ts',
  '/src/features/profile/api.ts',
  '/src/features/reports/api.ts',
  '/src/features/savings/api.ts',
  '/src/features/settings/accountData.ts',
  '/src/features/subscriptions/api.ts',
  // Auth is swapped wholesale in demo mode (AuthProvider uses demoAuth).
  '/src/features/auth/AuthProvider.tsx',
]);

describe('DemoApi contract', () => {
  it('every features/*/api.ts has a DemoApi entry', () => {
    expect(apiFiles.length).toBeGreaterThan(0);
    for (const f of apiFiles) {
      const name = f.split('/')[3]!;
      expect(Object.keys(demoApi), `${f} has no DemoApi key`).toContain(name);
    }
  });

  it('only known data modules import the Supabase client', () => {
    const offenders = Object.entries(rawSources)
      .filter(([, src]) => /from ['"]@\/shared\/lib\/supabase['"]/.test(src))
      .map(([path]) => path)
      .filter((path) => !SUPABASE_IMPORTERS.has(path));
    expect(offenders).toEqual([]);
  });

  for (const key of Object.keys(demoApi) as (keyof typeof demoApi)[]) {
    describe(key, () => {
      it('covers every real export (delegated or pure) and invents none', async () => {
        const real = await loaders[key]();
        const realFns = Object.keys(real);
        const demoKeys = Object.keys(demoApi[key]);
        const pure = PURE_EXPORTS[key];
        for (const name of realFns) {
          expect(
            demoKeys.includes(name) || pure.includes(name),
            `${key}.${name} unclassified`,
          ).toBe(true);
        }
        for (const name of demoKeys)
          expect(real, `${key}.${name} missing on real module`).toHaveProperty(name);
        for (const name of pure)
          expect(real, `${key}.${name} missing on real module`).toHaveProperty(name);
      });
    });
  }

  it('stubs reject and are detectable', async () => {
    const s = stub<() => Promise<unknown>>('x.y');
    expect(isStub(s)).toBe(true);
    await expect(s()).rejects.toThrow('demo: x.y not implemented');
    expect(isStub(() => 1)).toBe(false);
  });
});
