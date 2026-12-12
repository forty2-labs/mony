import { beforeEach, describe, expect, it } from 'vitest';

import type { SubscriptionInput } from '@/features/subscriptions/api';

import { exitDemo } from './demoMode';
import { getStore } from './store';
import { subscriptions } from './subscriptions';

const { createSubscription, deleteSubscription, listSubscriptions, updateSubscription } =
  subscriptions;

beforeEach(() => exitDemo());

const input = (over: Partial<SubscriptionInput> = {}): SubscriptionInput => ({
  name: 'Streamer',
  cost_original: 9.99,
  currency_original: 'GBP',
  exchange_rate: 1,
  cost_base: 9.99,
  billing_cycle: 'monthly',
  next_payment_date: '2099-01-01',
  is_active: true,
  ...over,
});

describe('demo subscriptions', () => {
  it('create, update and delete round-trip', async () => {
    const s = await createSubscription(input());
    expect(s.user_id).toBeTruthy();
    const u = await updateSubscription(s.id, { is_active: false });
    expect(u.is_active).toBe(false);
    expect(u.name).toBe('Streamer');
    await deleteSubscription(s.id);
    expect((await listSubscriptions()).some((x) => x.id === s.id)).toBe(false);
  });

  it('rejects updating a missing subscription', async () => {
    await expect(updateSubscription('nope', { name: 'x' })).rejects.toThrow();
  });

  it('lists active first, then by next payment date with nulls last', async () => {
    getStore().subscriptions.length = 0;
    const late = await createSubscription(input({ name: 'late', next_payment_date: '2099-05-01' }));
    const none = await createSubscription(input({ name: 'none', next_payment_date: null }));
    const soon = await createSubscription(input({ name: 'soon', next_payment_date: '2099-02-01' }));
    const off = await createSubscription(
      input({ name: 'off', is_active: false, next_payment_date: '2098-01-01' }),
    );
    expect((await listSubscriptions()).map((x) => x.id)).toEqual([
      soon.id,
      late.id,
      none.id,
      off.id,
    ]);
  });
});
