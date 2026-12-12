import { stub } from './stub';
import type { DemoApi } from './types';

export const demoApi: DemoApi = {
  budgets: {
    listBudgets: stub('budgets.listBudgets'),
    spendByCategory: stub('budgets.spendByCategory'),
    upsertBudget: stub('budgets.upsertBudget'),
    deleteBudget: stub('budgets.deleteBudget'),
    copyBudgets: stub('budgets.copyBudgets'),
  },
  categories: {
    listCategories: stub('categories.listCategories'),
    createCategory: stub('categories.createCategory'),
    updateCategory: stub('categories.updateCategory'),
    deleteCategory: stub('categories.deleteCategory'),
  },
  dashboard: {
    fetchOverview: stub('dashboard.fetchOverview'),
    fetchExpenseHeatmap: stub('dashboard.fetchExpenseHeatmap'),
  },
  expenses: {
    listExpenses: stub('expenses.listExpenses'),
    createExpense: stub('expenses.createExpense'),
    updateExpense: stub('expenses.updateExpense'),
    deleteExpense: stub('expenses.deleteExpense'),
  },
  import: { bulkImport: stub('import.bulkImport') },
  income: {
    listIncome: stub('income.listIncome'),
    createIncome: stub('income.createIncome'),
    updateIncome: stub('income.updateIncome'),
    deleteIncome: stub('income.deleteIncome'),
  },
  loans: {
    listLoans: stub('loans.listLoans'),
    createLoan: stub('loans.createLoan'),
    updateLoan: stub('loans.updateLoan'),
    recordRepayment: stub('loans.recordRepayment'),
    deleteLoan: stub('loans.deleteLoan'),
  },
  profile: {
    getProfile: stub('profile.getProfile'),
    updateProfile: stub('profile.updateProfile'),
  },
  reports: { fetchReport: stub('reports.fetchReport') },
  savings: {
    listGoals: stub('savings.listGoals'),
    createGoal: stub('savings.createGoal'),
    updateGoal: stub('savings.updateGoal'),
    contribute: stub('savings.contribute'),
    deleteGoal: stub('savings.deleteGoal'),
  },
  subscriptions: {
    listSubscriptions: stub('subscriptions.listSubscriptions'),
    createSubscription: stub('subscriptions.createSubscription'),
    updateSubscription: stub('subscriptions.updateSubscription'),
    deleteSubscription: stub('subscriptions.deleteSubscription'),
  },
  fx: { fetchRateToBase: stub('fx.fetchRateToBase') },
  account: {
    exportAllData: stub('account.exportAllData'),
    deleteAccount: stub('account.deleteAccount'),
  },
};
