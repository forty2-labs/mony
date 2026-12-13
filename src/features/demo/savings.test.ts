import { beforeEach, describe, expect, it } from 'vitest';

import { exitDemo } from './demoMode';
import { savings } from './savings';

const { contribute, createGoal, deleteGoal, listGoals, updateGoal } = savings;

beforeEach(() => exitDemo());

const input = (current = 200) => ({
  name: 'Holiday',
  target_amount_base: 1000,
  current_amount_base: current,
  deadline: null,
});

describe('demo savings', () => {
  it('create, list (oldest first), update and delete round-trip', async () => {
    const g = await createGoal(input());
    expect(g.user_id).toBeTruthy();
    const list = await listGoals();
    expect(list[list.length - 1].id).toBe(g.id);
    const u = await updateGoal(g.id, { name: 'Trip', deadline: '2099-01-01' });
    expect(u.name).toBe('Trip');
    expect(u.target_amount_base).toBe(1000);
    await deleteGoal(g.id);
    expect((await listGoals()).some((x) => x.id === g.id)).toBe(false);
  });

  it('rejects updating a missing goal', async () => {
    await expect(updateGoal('nope', { name: 'x' })).rejects.toThrow();
  });

  it('contribute adds and withdraws', async () => {
    const g = await createGoal(input());
    expect((await contribute(g.id, 50)).current_amount_base).toBe(250);
    expect((await contribute(g.id, -100)).current_amount_base).toBe(150);
  });

  it('contribute clamps at zero: -500 against 200 gives 0', async () => {
    const g = await createGoal(input(200));
    expect((await contribute(g.id, -500)).current_amount_base).toBe(0);
  });

  it('contribute rejects zero', async () => {
    const g = await createGoal(input());
    await expect(contribute(g.id, 0)).rejects.toThrow('Amount must not be zero');
  });

  it('contribute rejects an unknown goal', async () => {
    await expect(contribute('nope', 5)).rejects.toThrow('Savings goal not found');
  });
});
