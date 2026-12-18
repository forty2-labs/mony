import { type ReactNode, useState } from 'react';
import {
  Area,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { EmptyState } from '@/shared/components/EmptyState';
import { formatMoney } from '@/shared/lib/format';

import type { ReportCategory, ReportTrendPoint, ReportTx } from './api';

const INCOME_COLOR = 'rgb(var(--success))';
const EXPENSE_COLOR = 'rgb(var(--danger))';
const NET_COLOR = 'rgb(var(--content))';

/** A short colour key + label, used for the chart legend. */
function LegendChip({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-content-muted">
      <span className="h-[3px] w-3 rounded-sm" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

/** One "• Label £0.00" entry in the cash-flow hover pill. */
function PillEntry({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap">
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
      <span className="text-content-muted">{label}</span>
      <span className="font-semibold tabular-nums text-content">{formatMoney(value)}</span>
    </span>
  );
}

/** "£6k"-style axis ticks. */
function compactMoney(v: number): string {
  const abs = Math.abs(v);
  const sign = v < 0 ? '−' : '';
  if (abs >= 1000) return `${sign}£${Number((abs / 1000).toFixed(1))}k`;
  return `${sign}£${Math.round(abs)}`;
}

function TooltipBox({ rows }: { rows: { label: string; value: number; color: string }[] }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-2 text-xs shadow-soft-lg">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2 py-0.5">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: r.color }} />
          <span className="text-content-muted">{r.label}</span>
          <span className="ml-auto font-medium tabular-nums text-content">
            {formatMoney(r.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

interface PlottedPoint extends ReportTrendPoint {
  incomeLine: number;
  expensesLine: number;
  netLine: number;
}

/**
 * Hold each series at its last recorded level through months with no entries,
 * rather than letting the line dive to 0 (e.g. the current, not-yet-logged
 * month). Months before a series' first entry stay at 0. The real monthly
 * figures are kept alongside for the tooltip.
 */
function carryForward(data: ReportTrendPoint[]): PlottedPoint[] {
  let income = 0;
  let expenses = 0;
  return data.map((d) => {
    if (d.income > 0) income = d.income;
    if (d.expenses > 0) expenses = d.expenses;
    return { ...d, incomeLine: income, expensesLine: expenses, netLine: income - expenses };
  });
}

const OTHER_COLOR = '#98989D';
/** Categories drawn as their own line; the rest are folded into "Other". */
const MAX_CATEGORY_LINES = 6;

interface CategorySeries {
  key: string;
  name: string;
  color: string;
}

/**
 * Pivot expense transactions into one row per trend month with a column per
 * category: the biggest categories over the range get their own series, the
 * remainder is summed into "Other".
 */
function categorySeries(trend: ReportTrendPoint[], txs: ReportTx[]) {
  const totals = new Map<string, { color: string; total: number }>();
  for (const t of txs) {
    if (t.kind !== 'expense') continue;
    const c = totals.get(t.category) ?? { color: t.categoryColor, total: 0 };
    c.total += t.amountBase;
    totals.set(t.category, c);
  }
  const ranked = [...totals.entries()].sort((a, b) => b[1].total - a[1].total);
  const top = ranked.length > MAX_CATEGORY_LINES ? ranked.slice(0, MAX_CATEGORY_LINES - 1) : ranked;
  const series: CategorySeries[] = top.map(([name, c], i) => ({
    key: `c${i}`,
    name,
    color: c.color,
  }));
  const keyOf = new Map(series.map((s) => [s.name, s.key]));
  if (ranked.length > top.length) series.push({ key: 'other', name: 'Other', color: OTHER_COLOR });

  const rows = new Map<string, Record<string, number | string>>(
    trend.map((p) => [
      p.month,
      Object.fromEntries([['label', p.label], ...series.map((s) => [s.key, 0])]),
    ]),
  );
  for (const t of txs) {
    if (t.kind !== 'expense') continue;
    const row = rows.get(t.date.slice(0, 7));
    if (!row) continue;
    const key = keyOf.get(t.category) ?? 'other';
    row[key] = Number(row[key] ?? 0) + t.amountBase;
  }
  return { series, rows: [...rows.values()] };
}

/**
 * Monthly cash-flow: income and expenses as filled areas, with the resulting
 * net savings drawn as a line on the same axis so you can read the gap and the
 * savings trajectory at once. When transactions are passed, each of the
 * biggest expense categories is drawn as a thin line, stacked on the ones
 * below it so the lines never cross.
 */
export function TrendAreaChart({
  data,
  transactions,
  heading,
  animate = true,
}: {
  data: ReportTrendPoint[];
  /** Expense transactions in the range; adds one line per top category. */
  transactions?: ReportTx[];
  /** Title block shown to the left of the legend. */
  heading?: ReactNode;
  /** Draw the series in; turned off on revisits so cached data shows at once. */
  animate?: boolean;
}) {
  // The hovered month, shown in the summary pill above the plot.
  const [active, setActive] = useState<number | null>(null);
  const hasData = data.some((d) => d.income > 0 || d.expenses > 0);
  if (!hasData) {
    return (
      <div className="flex w-full flex-col">
        {heading}
        <EmptyState icon="reports" title="No activity in this range yet" />
      </div>
    );
  }

  const cats = transactions ? categorySeries(data, transactions) : { series: [], rows: [] };
  const plotted = carryForward(data).map((p, i) => ({ ...cats.rows[i], ...p }));
  const hasNegativeNet = plotted.some((d) => d.netLine < 0);

  const hovered = active == null ? undefined : plotted[active];

  return (
    <div className="flex w-full flex-col text-content-muted">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        {heading ?? <span />}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <LegendChip color={INCOME_COLOR} label="Income" />
          <LegendChip color={EXPENSE_COLOR} label="Expenses" />
          <LegendChip color={NET_COLOR} label="Net saved" />
          {cats.series.map((c) => (
            <LegendChip key={c.key} color={c.color} label={c.name} />
          ))}
        </div>
      </div>
      <div className="relative h-52 w-full sm:h-72">
        {hovered ? (
          <div
            aria-live="polite"
            className="pointer-events-none absolute right-0 top-0 z-10 flex max-w-full flex-wrap items-center gap-x-4 gap-y-1 rounded-[20px] bg-surface-2 px-3.5 py-2 text-xs"
          >
            <span className="font-semibold text-content">{hovered.label}</span>
            <PillEntry color={INCOME_COLOR} label="Income" value={hovered.income} />
            <PillEntry color={EXPENSE_COLOR} label="Expenses" value={hovered.expenses} />
            <PillEntry color={NET_COLOR} label="Net saved" value={hovered.net} />
          </div>
        ) : null}
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={plotted}
            margin={{ top: 8, right: 8, bottom: 0, left: -12 }}
            onMouseMove={(state) =>
              setActive(
                state.isTooltipActive && state.activeTooltipIndex != null
                  ? state.activeTooltipIndex
                  : null,
              )
            }
            onMouseLeave={() => setActive(null)}
          >
            <CartesianGrid vertical={false} stroke="rgb(var(--border))" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'currentColor', fontSize: 12 }}
              tickMargin={8}
              minTickGap={16}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={48}
              tick={{ fill: 'currentColor', fontSize: 12 }}
              tickFormatter={(v) => compactMoney(Number(v))}
            />
            {hasNegativeNet ? (
              <ReferenceLine y={0} stroke="rgb(128 128 128 / 0.35)" strokeWidth={1} />
            ) : null}
            {/* The pill above the plot shows the figures; this only draws the
                hover line and points. Category lines keep a small breakdown. */}
            <Tooltip
              cursor={{ stroke: 'rgb(var(--content-muted))', strokeWidth: 1 }}
              content={({ active: on, payload }) => {
                const point = payload?.[0]?.payload as PlottedPoint | undefined;
                if (!on || !point || cats.series.length === 0) return null;
                return (
                  <TooltipBox
                    rows={cats.series
                      .map((c) => ({
                        label: c.name,
                        color: c.color,
                        value: Number((point as unknown as Record<string, number>)[c.key] ?? 0),
                      }))
                      .filter((r) => r.value > 0)
                      .sort((a, b) => b.value - a.value)}
                  />
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="incomeLine"
              isAnimationActive={animate}
              stroke={INCOME_COLOR}
              strokeWidth={2}
              fill={INCOME_COLOR}
              fillOpacity={0.1}
              activeDot={{ r: 5, strokeWidth: 2, stroke: 'rgb(var(--surface))' }}
            />
            <Area
              type="monotone"
              dataKey="expensesLine"
              isAnimationActive={animate}
              stroke={EXPENSE_COLOR}
              strokeWidth={2}
              fill={EXPENSE_COLOR}
              fillOpacity={0.1}
              activeDot={{ r: 5, strokeWidth: 2, stroke: 'rgb(var(--surface))' }}
            />
            <Line
              type="monotone"
              dataKey="netLine"
              isAnimationActive={animate}
              stroke={NET_COLOR}
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              activeDot={{ r: 5, strokeWidth: 2, stroke: 'rgb(var(--surface))' }}
            />
            {/* Stacked: each category line sits on top of the one before, so the
                top line traces that month's total spend. Biggest category first. */}
            {cats.series.map((c) => (
              <Area
                key={c.key}
                type="monotone"
                dataKey={c.key}
                name={c.name}
                stackId="categories"
                isAnimationActive={animate}
                stroke={c.color}
                strokeWidth={1.5}
                fill="none"
                dot={false}
                activeDot={{ r: 3, strokeWidth: 0 }}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Donut of category shares. Renders the top slices; a caller-supplied list is
 *  assumed to already be sorted by total descending. */
export function CategoryDonut({ data }: { data: ReportCategory[] }) {
  if (data.length === 0) return <EmptyState icon="budgets" title="Nothing to break down yet" />;

  const total = data.reduce((a, c) => a + c.total, 0);

  return (
    <div className="relative h-56 w-full text-content-muted">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="total"
            nameKey="name"
            innerRadius="62%"
            outerRadius="100%"
            paddingAngle={1.5}
            stroke="none"
          >
            {data.map((c) => (
              <Cell key={c.name} fill={c.color} />
            ))}
          </Pie>
          <Tooltip
            content={({ active, payload }) =>
              active && payload && payload.length ? (
                <TooltipBox
                  rows={[
                    {
                      label: String(payload[0]?.name ?? ''),
                      value: Number(payload[0]?.value ?? 0),
                      color: (payload[0]?.payload as ReportCategory)?.color ?? '#888',
                    },
                  ]}
                />
              ) : null
            }
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xs text-content-muted">Total</span>
        <span className="text-lg font-semibold tabular-nums text-content">
          {formatMoney(total)}
        </span>
      </div>
    </div>
  );
}
