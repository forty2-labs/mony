import { beforeEach, describe, expect, it } from 'vitest';

import { exitDemo } from './demoMode';
import { expenses } from './expenses';
import { importApi } from './import';
import { income } from './income';

const { bulkImport } = importApi;
const { listExpenses } = expenses;
const { listIncome } = income;

beforeEach(() => exitDemo());

const row = (notes: string, occurred_on: string) => ({
  category_id: null,
  amount_original: 5,
  currency_original: 'GBP',
  exchange_rate: 1,
  amount_base: 5,
  occurred_on,
  notes,
});

describe('demo bulkImport', () => {
  it('appends rows and returns counts', async () => {
    const res = await bulkImport({
      expenses: [row('imp-a', '2096-01-01'), row('imp-b', '2096-01-02')],
      income: [row('imp-c', '2096-01-03')],
    });
    expect(res).toEqual({ expenses: 2, income: 1 });
    expect((await listExpenses({ from: '2096-01-01', to: '2096-12-31' })).length).toBe(2);
    expect((await listIncome({ from: '2096-01-01', to: '2096-12-31' })).length).toBe(1);
  });
});
