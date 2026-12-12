import { describe, expect, it } from 'vitest';

import { demoApi } from './index';
import { isStub } from './stub';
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

describe('DemoApi contract', () => {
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
    expect(isStub(demoApi.dashboard.fetchOverview)).toBe(true);
    await expect(demoApi.dashboard.fetchOverview()).rejects.toThrow(
      'demo: dashboard.fetchOverview not implemented',
    );
    expect(isStub(() => 1)).toBe(false);
  });
});
