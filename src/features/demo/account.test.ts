import { beforeEach, describe, expect, it } from 'vitest';

import { account } from './account';
import { exitDemo } from './demoMode';

beforeEach(() => exitDemo());

describe('demo account', () => {
  it('exports the real envelope', async () => {
    const blob = await account.exportAllData();
    expect(blob.type).toBe('application/json');
    const j = JSON.parse(await blob.text());
    expect(Object.keys(j)).toEqual([
      'format',
      'version',
      'exported_at',
      'profile',
      'categories',
      'expenses',
      'income',
      'budgets',
      'savings_goals',
      'loans',
      'subscriptions',
      'exchange_rates',
      'audit_logs',
    ]);
    expect(j).toMatchObject({
      format: 'mony-export',
      version: 1,
      exchange_rates: [],
      audit_logs: [],
    });
    expect(j.categories.length).toBeGreaterThan(0);
    expect(j.profile.display_name).toBeTruthy();
  });

  it('deleteAccount rejects', async () => {
    await expect(account.deleteAccount('a@b.c')).rejects.toThrow('Not available in the demo');
  });
});
