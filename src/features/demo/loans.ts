import type { LoanRow } from '@/shared/types/database';

import { DEMO_USER_ID } from './demoMode';
import { applyPatch } from './patch';
import { clone, getStore, newId, nowIso } from './store';
import type { DemoApi } from './types';

const find = (id: string) => getStore().loans.find((l) => l.id === id);
const round2 = (n: number) => Math.round(n * 100) / 100;

export const loans: DemoApi['loans'] = {
  async listLoans(filter = 'all') {
    const rows = getStore().loans.filter((l) =>
      filter === 'all'
        ? true
        : filter === 'open'
          ? l.status === 'outstanding' || l.status === 'partially_repaid'
          : l.status === filter,
    );
    return clone(rows).sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async createLoan(input) {
    const now = nowIso();
    const row: LoanRow = {
      ...input,
      id: newId(),
      user_id: DEMO_USER_ID,
      amount_repaid_base: 0,
      created_at: now,
      updated_at: now,
    };
    getStore().loans.push(row);
    return clone(row);
  },

  async updateLoan(id, patch) {
    const row = find(id);
    if (!row) throw new Error('Loan not found');
    // Mirrors check loans_repaid_le_amount.
    if ((patch.amount_base ?? row.amount_base) < row.amount_repaid_base) {
      throw Object.assign(
        new Error(
          'new row for relation "loans" violates check constraint "loans_repaid_le_amount"',
        ),
        { code: '23514' },
      );
    }
    applyPatch(row, patch);
    row.updated_at = nowIso();
    return clone(row);
  },

  // Mirrors record_loan_repayment(): capped at the loan amount, written_off is sticky.
  async recordRepayment(id, amount) {
    if (!(amount > 0)) {
      throw Object.assign(new Error('Repayment must be greater than zero'), { code: '22023' });
    }
    const row = find(id);
    if (!row) throw Object.assign(new Error('Loan not found'), { code: 'P0002' });
    const repaid = Math.min(row.amount_base, round2(row.amount_repaid_base + amount));
    row.amount_repaid_base = repaid;
    if (row.status !== 'written_off') {
      row.status = repaid >= row.amount_base && row.amount_base > 0 ? 'repaid' : 'partially_repaid';
    }
    row.updated_at = nowIso();
    return clone(row);
  },

  async deleteLoan(id) {
    const s = getStore();
    s.loans = s.loans.filter((l) => l.id !== id);
  },
};
