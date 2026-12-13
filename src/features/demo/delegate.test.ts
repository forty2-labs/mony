import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { listExpenses } from '@/features/expenses/api';

import { enterDemo, exitDemo } from './demoMode';
import { demoApi } from './index';

const mocks = vi.hoisted(() => {
  const calls: string[] = [];
  // A Supabase stand-in where every property is a recorded, chainable call that resolves empty.
  const chain: unknown = new Proxy(function () {}, {
    get(_t, prop) {
      if (prop === 'then')
        return (resolve: (v: unknown) => void) => resolve({ data: [], error: null });
      calls.push(String(prop));
      return chain;
    },
    apply: () => chain,
  });

  const RESULT = { demo: true };
  const fns = new Map<string, ReturnType<typeof vi.fn>>();
  const fn = (path: string) => {
    if (!fns.has(path))
      fns.set(
        path,
        vi.fn(() => Promise.resolve(RESULT)),
      );
    return fns.get(path)!;
  };
  const demo = new Proxy(
    {},
    {
      get: (_t, feature) =>
        new Proxy({}, { get: (_u, name) => fn(`${String(feature)}.${String(name)}`) }),
    },
  );
  return { calls, chain, RESULT, fns, fn, demo };
});

vi.mock('@/shared/lib/supabase', () => ({ supabase: mocks.chain }));
vi.mock('./load', () => ({ loadDemo: () => Promise.resolve(mocks.demo) }));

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

const cases = (Object.keys(demoApi) as (keyof typeof demoApi)[]).flatMap((feature) =>
  Object.keys(demoApi[feature]).map((name) => [feature, name] as const),
);

describe('demo hand-off', () => {
  const fetchSpy = vi.fn();

  beforeEach(() => {
    mocks.calls.length = 0;
    mocks.fns.clear();
    vi.stubGlobal('fetch', fetchSpy);
    fetchSpy.mockClear();
  });

  afterEach(() => {
    exitDemo();
    vi.unstubAllGlobals();
  });

  it('uses the real path when demo mode is off', async () => {
    await expect(listExpenses({})).resolves.toEqual([]);
    expect(mocks.calls).toContain('from');
    expect(mocks.fns.size).toBe(0);
  });

  it('hands off to the demo when demo mode is on', async () => {
    enterDemo();
    const filters = { search: 'coffee' };
    await expect(listExpenses(filters)).resolves.toBe(mocks.RESULT);
    expect(mocks.fn('expenses.listExpenses')).toHaveBeenCalledExactlyOnceWith(filters);
    expect(mocks.calls).toEqual([]);
  });

  it.each(cases)('%s.%s delegates in demo mode', async (feature, name) => {
    enterDemo();
    const real = (await loaders[feature]())[name] as (...a: unknown[]) => Promise<unknown>;
    const args = ['a1', 'a2', 'a3'];
    await expect(real(...args)).resolves.toBe(mocks.RESULT);

    const demoFn = mocks.fn(`${feature}.${name}`);
    expect(demoFn).toHaveBeenCalledOnce();
    const passed = demoFn.mock.calls[0];
    expect(passed).toEqual(args.slice(0, passed.length));
    expect(mocks.calls).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
