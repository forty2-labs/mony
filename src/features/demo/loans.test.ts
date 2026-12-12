import { beforeEach, describe, expect, it } from 'vitest';

import type { LoanInput } from '@/features/loans/api';

import { exitDemo } from './demoMode';
import { loans } from './loans';

const { createLoan, deleteLoan, listLoans, recordRepayment, updateLoan } = loans;

beforeEach(() => exitDemo());

const input = (over: Partial<LoanInput> = {}): LoanInput => ({
  person_name: 'Sam',
  amount_original: 100,
  currency_original: 'GBP',
  exchange_rate: 1,
  amount_base: 100,
  expected_return_date: null,
  status: 'outstanding',
  notes: null,
  ...over,
});

describe('demo loans', () => {
  it('create starts with nothing repaid; update patches; delete removes', async () => {
    const l = await createLoan(input());
    expect(l.amount_repaid_base).toBe(0);
    const u = await updateLoan(l.id, { person_name: 'Alex' });
    expect(u.person_name).toBe('Alex');
    expect(u.amount_base).toBe(100);
    await deleteLoan(l.id);
    expect((await listLoans()).some((x) => x.id === l.id)).toBe(false);
  });

  it('rejects updating a missing loan', async () => {
    await expect(updateLoan('nope', { notes: 'x' })).rejects.toThrow();
  });

  it('update rejects lowering the amount below what is repaid (23514)', async () => {
    const l = await createLoan(input());
    await recordRepayment(l.id, 60);
    await expect(updateLoan(l.id, { amount_base: 50 })).rejects.toMatchObject({ code: '23514' });
  });

  it('lists newest first and filters by status', async () => {
    const a = await createLoan(input({ person_name: 'A' }));
    const b = await createLoan(input({ person_name: 'B', status: 'written_off' }));
    const c = await createLoan(input({ person_name: 'C', status: 'partially_repaid' }));
    const d = await createLoan(input({ person_name: 'D', status: 'repaid' }));
    const ids = (await listLoans('all')).map((x) => x.id);
    expect(ids.indexOf(d.id)).toBeLessThan(ids.indexOf(a.id));
    const open = (await listLoans('open')).map((x) => x.id);
    expect(open).toEqual(expect.arrayContaining([a.id, c.id]));
    expect(open).not.toContain(b.id);
    expect(open).not.toContain(d.id);
    expect((await listLoans('written_off')).map((x) => x.id)).toContain(b.id);
    expect((await listLoans('repaid')).every((x) => x.status === 'repaid')).toBe(true);
    expect((await listLoans('outstanding')).every((x) => x.status === 'outstanding')).toBe(true);
  });

  it('a partial repayment makes it partially_repaid', async () => {
    const l = await createLoan(input());
    const r = await recordRepayment(l.id, 30);
    expect(r.amount_repaid_base).toBe(30);
    expect(r.status).toBe('partially_repaid');
  });

  it('over-repaying caps at the amount: 100 with 30 repaid, repaying 80, is repaid 100', async () => {
    const l = await createLoan(input());
    await recordRepayment(l.id, 30);
    const r = await recordRepayment(l.id, 80);
    expect(r.amount_repaid_base).toBe(100);
    expect(r.status).toBe('repaid');
  });

  it('written_off stays written_off', async () => {
    const l = await createLoan(input({ status: 'written_off' }));
    const r = await recordRepayment(l.id, 100);
    expect(r.amount_repaid_base).toBe(100);
    expect(r.status).toBe('written_off');
  });

  it('rejects a zero or negative repayment', async () => {
    const l = await createLoan(input());
    await expect(recordRepayment(l.id, 0)).rejects.toThrow('Repayment must be greater than zero');
    await expect(recordRepayment(l.id, -5)).rejects.toThrow('Repayment must be greater than zero');
  });

  it('rejects an unknown loan', async () => {
    await expect(recordRepayment('nope', 5)).rejects.toThrow('Loan not found');
  });
});
