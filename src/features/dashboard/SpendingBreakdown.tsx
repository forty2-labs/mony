import type { ReportCategory } from '@/features/reports/api';
import { CategoryBadge } from '@/shared/components/CategoryBadge';
import { EmptyState } from '@/shared/components/EmptyState';
import { type IconName } from '@/shared/components/Icon';
import { Skeleton } from '@/shared/components/Skeleton';
import { formatMoney } from '@/shared/lib/format';

/** Categories listed on their own; the rest are folded into one "N others" row. */
const SHOWN = 5;

/** Neutral grey for the folded "N others" row (matches CategoryBadge's fallback). */
const OTHERS_COLOR = '#98989D';

const wholePounds = (v: number) => formatMoney(Math.round(v)).replace(/\.00$/, '');

interface Row {
  name: string;
  icon: IconName;
  color: string;
  total: number;
  pct: number;
}

function rowsFor(categories: ReportCategory[]): Row[] {
  const fold = categories.length > SHOWN + 1;
  const shown = fold ? categories.slice(0, SHOWN) : categories;
  const rows: Row[] = shown.map((c) => ({
    name: c.name,
    icon: (c.icon as IconName) || 'tag',
    color: c.color,
    total: c.total,
    pct: c.pct,
  }));
  if (fold) {
    const rest = categories.slice(SHOWN);
    rows.push({
      name: `${rest.length} others`,
      icon: 'ellipsis',
      color: OTHERS_COLOR,
      total: rest.reduce((a, c) => a + c.total, 0),
      pct: rest.reduce((a, c) => a + c.pct, 0),
    });
  }
  return rows;
}

/** "Where it went": the biggest expense categories as a share of all spending. */
export function SpendingBreakdown({
  categories,
  total,
  loading,
}: {
  categories: ReportCategory[] | undefined;
  total: number | undefined;
  loading: boolean;
}) {
  return (
    <section aria-label="Where it went" className="card flex flex-col gap-5 p-6">
      <div>
        <h2 className="text-base font-semibold tracking-[-0.01em]">Where it went</h2>
        {categories && total != null && categories.length > 0 ? (
          <p className="text-xs text-content-muted">
            {formatMoney(total)} across {categories.length}{' '}
            {categories.length === 1 ? 'category' : 'categories'}
          </p>
        ) : null}
      </div>
      {loading || !categories ? (
        <div className="space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState icon="expenses" title="No spending in this range" />
      ) : (
        <ul className="flex flex-col gap-4">
          {rowsFor(categories).map((r) => (
            <li key={r.name} className="flex items-center gap-3">
              <CategoryBadge color={r.color} icon={r.icon} size={32} />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex items-start gap-2 text-xs">
                  <span className="min-w-0 flex-1 truncate font-medium">{r.name}</span>
                  <span className="tabular-nums text-content-muted">{Math.round(r.pct)}%</span>
                  <span className="font-semibold tabular-nums">{wholePounds(r.total)}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.min(100, r.pct)}%`, backgroundColor: r.color }}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
