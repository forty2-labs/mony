import type { DemoApi } from './types';

/** Fixed, plausible GBP value of one unit of each currency. Covers every code in CURRENCIES. */
const GBP_PER_UNIT: Record<string, number> = {
  GBP: 1,
  EUR: 0.8542,
  USD: 0.79,
  CAD: 0.58,
  AUD: 0.52,
  CHF: 0.89,
  JPY: 0.0053,
  INR: 0.0094,
  NGN: 0.00052,
  PKR: 0.0028,
  PLN: 0.2,
  SEK: 0.073,
  TRY: 0.023,
  ZAR: 0.043,
  CNY: 0.109,
  NOK: 0.074,
  DKK: 0.1145,
  NZD: 0.47,
  SGD: 0.59,
  HKD: 0.101,
  AED: 0.215,
  BRL: 0.14,
  ETB: 0.0058,
};

export const fx: DemoApi['fx'] = {
  async fetchRateToBase(from, _date, to = 'GBP') {
    if (from === to) return { rate: 1, source: 'identity' };
    const f = GBP_PER_UNIT[from];
    const t = GBP_PER_UNIT[to];
    if (f === undefined || t === undefined) return null;
    return { rate: f / t, source: 'cache' };
  },
};
