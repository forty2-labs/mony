import { beforeEach, describe, expect, it } from 'vitest';

import { exitDemo } from './demoMode';
import { profile } from './profile';

beforeEach(() => exitDemo());

describe('demo profile', () => {
  it('getProfile returns a clone', async () => {
    const p = await profile.getProfile();
    p.display_name = 'mutated';
    expect((await profile.getProfile()).display_name).not.toBe('mutated');
  });

  it('updateProfile applies granted columns and skips undefined', async () => {
    const before = await profile.getProfile();
    const u = await profile.updateProfile(before.id, {
      display_name: 'Sam',
      inactivity_timeout_minutes: 15,
      internal_transfer_names: ['savings pot'],
    });
    expect(u).toMatchObject({
      display_name: 'Sam',
      inactivity_timeout_minutes: 15,
      internal_transfer_names: ['savings pot'],
      base_currency: before.base_currency,
    });
    await profile.updateProfile(before.id, { display_name: undefined });
    expect((await profile.getProfile()).display_name).toBe('Sam');
  });

  it('rejects non-granted columns like PostgREST (42501)', async () => {
    const p = await profile.getProfile();
    const bad = { id: 'x' } as never;
    await expect(profile.updateProfile(p.id, bad)).rejects.toMatchObject({ code: '42501' });
    expect((await profile.getProfile()).id).toBe(p.id);
  });
});
