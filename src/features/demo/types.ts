/**
 * The contract every demo implementation must meet: each entry is the exact signature of the real
 * async data function, so a drift in the real API fails typecheck here.
 */
type Api<T, K extends keyof T> = Pick<T, K>;

export type DemoApi = {
  budgets: Api<
    typeof import('@/features/budgets/api'),
    'listBudgets' | 'spendByCategory' | 'upsertBudget' | 'deleteBudget' | 'copyBudgets'
  >;
  categories: Api<
    typeof import('@/features/categories/api'),
    'listCategories' | 'createCategory' | 'updateCategory' | 'deleteCategory'
  >;
  dashboard: Api<
    typeof import('@/features/dashboard/api'),
    'fetchOverview' | 'fetchExpenseHeatmap'
  >;
  expenses: Api<
    typeof import('@/features/expenses/api'),
    'listExpenses' | 'createExpense' | 'updateExpense' | 'deleteExpense'
  >;
  import: Api<typeof import('@/features/import/api'), 'bulkImport'>;
  income: Api<
    typeof import('@/features/income/api'),
    'listIncome' | 'createIncome' | 'updateIncome' | 'deleteIncome'
  >;
  loans: Api<
    typeof import('@/features/loans/api'),
    'listLoans' | 'createLoan' | 'updateLoan' | 'recordRepayment' | 'deleteLoan'
  >;
  profile: Api<typeof import('@/features/profile/api'), 'getProfile' | 'updateProfile'>;
  reports: Api<typeof import('@/features/reports/api'), 'fetchReport'>;
  savings: Api<
    typeof import('@/features/savings/api'),
    'listGoals' | 'createGoal' | 'updateGoal' | 'contribute' | 'deleteGoal'
  >;
  subscriptions: Api<
    typeof import('@/features/subscriptions/api'),
    'listSubscriptions' | 'createSubscription' | 'updateSubscription' | 'deleteSubscription'
  >;
  fx: Api<typeof import('@/features/fx/fxService'), 'fetchRateToBase'>;
  account: Api<typeof import('@/features/settings/accountData'), 'exportAllData' | 'deleteAccount'>;
};

/** Real exports that are not delegated to the demo (pure helpers, constants). */
export const PURE_EXPORTS: Record<keyof DemoApi, readonly string[]> = {
  budgets: ['monthToPeriod'],
  categories: [],
  dashboard: ['currentMonth', 'shiftMonth', 'monthLabel'],
  expenses: [],
  import: [],
  income: [],
  loans: [],
  profile: ['normaliseTransferNames'],
  reports: ['RANGE_OPTIONS', 'resolveRange', 'buildReport'],
  savings: [],
  subscriptions: ['monthlyEquivalent'],
  fx: [],
  account: ['downloadBlob'],
};
