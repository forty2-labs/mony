import { account } from './account';
import { budgets } from './budgets';
import { categories } from './categories';
import { dashboard } from './dashboard';
import { expenses } from './expenses';
import { fx } from './fx';
import { importApi } from './import';
import { income } from './income';
import { loans } from './loans';
import { profile } from './profile';
import { reports } from './reports';
import { savings } from './savings';
import { subscriptions } from './subscriptions';
import type { DemoApi } from './types';

export const demoApi: DemoApi = {
  budgets,
  categories,
  dashboard,
  expenses,
  import: importApi,
  income,
  loans,
  profile,
  reports,
  savings,
  subscriptions,
  fx,
  account,
};
