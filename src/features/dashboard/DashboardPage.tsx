import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';

import { useAuth } from '@/features/auth/AuthProvider';
import type { ExpenseInput } from '@/features/expenses/api';
import { ExpenseFormModal } from '@/features/expenses/ExpenseFormModal';
import { useExpenseMutations } from '@/features/expenses/hooks';
import { useLoans } from '@/features/loans/hooks';
import { useReport } from '@/features/reports/hooks';
import { Delta, ExportMenu } from '@/features/reports/ReportSections';
import { Icon } from '@/shared/components/Icon';
import { PageHeader } from '@/shared/components/PageHeader';
import { Skeleton } from '@/shared/components/Skeleton';
import { StatCard } from '@/shared/components/StatCard';
import { useToast } from '@/shared/components/Toast';
import { cn } from '@/shared/lib/cn';
import { useFirstVisit } from '@/shared/lib/firstVisit';
import { formatMoney, todayISO } from '@/shared/lib/format';

import { CategoryMonthTable } from './CategoryMonthTable';
import { compareLabelFor } from './compareLabel';
import { useOverview } from './hooks';
import { RangePicker } from './RangePicker';
import { SpendingBreakdown } from './SpendingBreakdown';
import { usePersistedRange } from './usePersistedRange';

// Recharts is heavy — split it into its own chunk loaded on demand.
const TrendAreaChart = lazy(() =>
  import('@/features/reports/ReportCharts').then((m) => ({ default: m.TrendAreaChart })),
);

/** A gentle rise-and-fade used to stagger the stat cards in on load. */
const CARD_VARIANT = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
} as const;

/** Money value that tweens from its previous figure to the new one — so totals
 *  visibly count up on load and glide when the range changes. */
function AnimatedMoney({ value }: { value: number }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => formatMoney(v));
  useEffect(() => {
    const controls = animate(mv, value, { duration: 0.7, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [mv, value]);
  return <motion.span>{text}</motion.span>;
}

function greetingFor(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/** "the last 12 months", "this month", "all time" — a range label mid-sentence. */
function rangePhrase(label: string): string {
  const l = label.toLowerCase();
  return l.startsWith('last') ? `the ${l}` : l;
}

/** The header's one-line takeaway: how much of the income in range was kept. */
function summaryLine(
  savingsRate: number | null | undefined,
  label: string | undefined,
): React.ReactNode {
  if (savingsRate == null || !label) return 'Your financial overview at a glance.';
  const when = rangePhrase(label);
  if (savingsRate < 0) return `You spent more than you earned over ${when}.`;
  const kept = `You kept ${Math.round(savingsRate)}% of what you earned`;
  return (
    <>
      <span className="sm:hidden">{kept}.</span>
      <span className="hidden sm:inline">
        {kept} over {when}.
      </span>
    </>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const name = user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'there';

  const [range, setRange] = usePersistedRange();
  // Entrance animations only on the first visit; revisits show cached data at once.
  const intro = useFirstVisit('dashboard');
  const { data: report, isLoading } = useReport(range);
  const { data: overview } = useOverview();
  const { data: openLoans } = useLoans('open');
  const { create } = useExpenseMutations();
  const toast = useToast();
  const [quickAdd, setQuickAdd] = useState(false);

  const loanSummary = useMemo(() => {
    if (!openLoans) return undefined;
    const today = todayISO();
    return {
      outstanding: openLoans.reduce(
        (a, l) => a + Number(l.amount_base) - Number(l.amount_repaid_base),
        0,
      ),
      count: openLoans.length,
      overdue: openLoans.filter((l) => l.expected_return_date && l.expected_return_date < today)
        .length,
    };
  }, [openLoans]);

  // Money lent out is still yours — it's expected back — so count what's
  // outstanding on open loans towards net worth.
  const netWorth = overview ? overview.balance + (loanSummary?.outstanding ?? 0) : undefined;

  const compareLabel = compareLabelFor(report?.range.key);

  const handleQuickAdd = (input: ExpenseInput) => {
    create.mutate(input, {
      onSuccess: () => {
        toast.success('Expense added');
        setQuickAdd(false);
      },
      onError: (e) => toast.error(e instanceof Error ? e.message : 'Save failed'),
    });
  };

  return (
    <div>
      <PageHeader
        title={`${greetingFor()}, ${name}`}
        subtitle={summaryLine(report?.savingsRate, report?.range.label)}
        actions={
          <div data-print-hide className="flex flex-wrap items-center gap-2">
            <RangePicker value={range} onChange={setRange} />
            {/* On phones, Quick add lives in the tab bar and exporting is a desktop job. */}
            <div className="hidden lg:block">
              <ExportMenu data={report} />
            </div>
            <button className="btn-primary hidden lg:inline-flex" onClick={() => setQuickAdd(true)}>
              <Icon name="plus" size={16} />
              Quick add
            </button>
          </div>
        }
      />

      {/* Stat cards */}
      {isLoading || !report ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className={cn('h-36', i === 0 && 'col-span-2 xl:col-span-1')} />
          ))}
        </div>
      ) : (
        <motion.div
          className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5"
          initial={intro ? 'hidden' : false}
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.07 } } }}
        >
          <motion.div variants={CARD_VARIANT} className="col-span-2 h-full xl:col-span-1">
            <StatCard
              label="Net worth"
              feature
              value={netWorth == null ? '—' : <AnimatedMoney value={netWorth} />}
              accent={netWorth != null && netWorth < 0 ? 'danger' : 'brand'}
              icon="wallet"
              hint={
                loanSummary?.outstanding
                  ? `Includes ${formatMoney(loanSummary.outstanding)} owed to you`
                  : 'All-time income − expenses'
              }
            />
          </motion.div>
          <motion.div variants={CARD_VARIANT} className="h-full">
            <StatCard
              label="Income"
              value={<AnimatedMoney value={report.totalIncome} />}
              icon="income"
            >
              <Delta
                current={report.totalIncome}
                previous={report.prev?.totalIncome}
                higherIsGood
                compareLabel={compareLabel}
              />
            </StatCard>
          </motion.div>
          <motion.div variants={CARD_VARIANT} className="h-full">
            <StatCard
              label="Expenses"
              value={<AnimatedMoney value={report.totalExpenses} />}
              icon="expenses"
            >
              <Delta
                current={report.totalExpenses}
                previous={report.prev?.totalExpenses}
                higherIsGood={false}
                compareLabel={compareLabel}
              />
            </StatCard>
          </motion.div>
          <motion.div variants={CARD_VARIANT} className="h-full">
            <StatCard
              label="Net saved"
              value={<AnimatedMoney value={report.net} />}
              accent={report.net < 0 ? 'danger' : 'neutral'}
              icon="trending-up"
            >
              <Delta
                current={report.net}
                previous={report.prev?.net}
                higherIsGood
                compareLabel={compareLabel}
              />
            </StatCard>
          </motion.div>
          <motion.div variants={CARD_VARIANT} className="h-full">
            <StatCard
              label="Loans out"
              value={loanSummary ? <AnimatedMoney value={loanSummary.outstanding} /> : '—'}
              accent={loanSummary?.overdue ? 'warning' : 'neutral'}
              icon="loans"
              hint={
                !loanSummary
                  ? undefined
                  : loanSummary.count === 0
                    ? 'No open loans'
                    : `Across ${loanSummary.count} open loan${loanSummary.count === 1 ? '' : 's'}${
                        loanSummary.overdue ? ` · ${loanSummary.overdue} overdue` : ''
                      }`
              }
            />
          </motion.div>
        </motion.div>
      )}

      {/* Cash flow + where the money went */}
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-label="Cash flow" className="card min-w-0 p-6">
          {isLoading || !report ? (
            <Skeleton className="h-[22rem] w-full" />
          ) : (
            <Suspense fallback={<Skeleton className="h-[22rem] w-full" />}>
              <TrendAreaChart
                data={report.trend}
                animate={intro}
                heading={
                  <div>
                    <h2 className="text-base font-semibold tracking-[-0.01em] text-content">
                      Cash flow
                    </h2>
                    <p className="hidden text-xs text-content-muted sm:block">
                      Income, expenses and what was left each month
                    </p>
                  </div>
                }
              />
            </Suspense>
          )}
        </section>
        <SpendingBreakdown
          categories={report?.expenseCategories}
          total={report?.totalExpenses}
          loading={isLoading}
        />
      </div>

      {/* Category × month breakdown */}
      {/* A 12-column grid doesn't fit a phone; the cards above cover the summary. */}
      <section aria-label="Month by month" className="card mt-4 hidden p-5 md:block">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-3 pt-1">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.01em]">Month by month</h2>
            <p className="text-xs text-content-muted">
              Every category{report ? ` over ${rangePhrase(report.range.label)}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-content-muted">
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded-[5px] bg-success/15" />
              Better than the month before
            </span>
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded-[5px] bg-danger/15" />
              Worse than the month before
            </span>
          </div>
        </div>
        <CategoryMonthTable rows={report?.transactions} range={report?.range} loading={isLoading} />
      </section>

      <ExpenseFormModal
        open={quickAdd}
        onClose={() => setQuickAdd(false)}
        onSubmit={handleQuickAdd}
        saving={create.isPending}
      />
    </div>
  );
}
