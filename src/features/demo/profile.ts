import { applyPatch } from './patch';
import { clone, getStore, nowIso } from './store';
import type { DemoApi } from './types';

/** The column-level UPDATE grant from 0003_security_hardening.sql. */
const GRANTED = new Set([
  'display_name',
  'base_currency',
  'inactivity_timeout_minutes',
  'internal_transfer_names',
]);

export const profile: DemoApi['profile'] = {
  async getProfile() {
    return clone(getStore().profile);
  },

  async updateProfile(_userId, patch) {
    for (const [k, v] of Object.entries(patch)) {
      if (v !== undefined && !GRANTED.has(k)) {
        // What PostgREST returns for an UPDATE on a column the role has no privilege on.
        throw Object.assign(new Error(`permission denied for table profiles (column ${k})`), {
          code: '42501',
        });
      }
    }
    const row = getStore().profile;
    applyPatch(row, patch);
    row.updated_at = nowIso();
    return clone(row);
  },
};
