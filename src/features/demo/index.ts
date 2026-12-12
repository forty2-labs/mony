import { budgets } from './budgets';
import { categories } from './categories';
import { expenses } from './expenses';
import { importApi } from './import';
import { income } from './income';
import { loans } from './loans';
import { savings } from './savings';
import { stub } from './stub';
import { subscriptions } from './subscriptions';
import type { DemoApi } from './types';

export const demoApi: DemoApi = {
  budgets,
  categories,
  dashboard: {
    fetchOverview: stub('dashboard.fetchOverview'),
    fetchExpenseHeatmap: stub('dashboard.fetchExpenseHeatmap'),
  },
  expenses,
  import: importApi,
  income,
  loans,
  profile: {
    getProfile: stub('profile.getProfile'),
    updateProfile: stub('profile.updateProfile'),
  },
  reports: { fetchReport: stub('reports.fetchReport') },
  savings,
  subscriptions,
  fx: { fetchRateToBase: stub('fx.fetchRateToBase') },
  account: {
    exportAllData: stub('account.exportAllData'),
    deleteAccount: stub('account.deleteAccount'),
  },
};
