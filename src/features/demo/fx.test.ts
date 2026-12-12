import { describe, expect, it } from 'vitest';

import { CURRENCY_CODES } from '@/shared/lib/currencies';

import { fx } from './fx';

describe('demo fx', () => {
  it('has a rate for every currency the app offers', async () => {
    for (const code of CURRENCY_CODES.filter((c) => c !== 'GBP'))
      expect(await fx.fetchRateToBase(code, '2025-01-01'), code).not.toBeNull();
  });

  it('identity, known and unknown currencies', async () => {
    expect(await fx.fetchRateToBase('GBP', '2025-01-01')).toEqual({ rate: 1, source: 'identity' });
    const eur = await fx.fetchRateToBase('EUR', '2025-01-01');
    expect(eur?.source).toBe('cache');
    expect(eur!.rate).toBeGreaterThan(0);
    expect(await fx.fetchRateToBase('XXX', '2025-01-01')).toBeNull();
  });

  it('converts between two non-base currencies via GBP', async () => {
    const eurGbp = (await fx.fetchRateToBase('EUR', 'd'))!.rate;
    const usdGbp = (await fx.fetchRateToBase('USD', 'd'))!.rate;
    const r = await fx.fetchRateToBase('EUR', 'd', 'USD');
    expect(r!.rate).toBeCloseTo(eurGbp / usdGbp, 6);
    expect((await fx.fetchRateToBase('GBP', 'd', 'EUR'))!.rate).toBeCloseTo(1 / eurGbp, 6);
  });
});
