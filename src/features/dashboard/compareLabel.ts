/** How the equal-length previous window reads for a range, for delta labels. */
export function compareLabelFor(key: string | undefined): string {
  if (key === 'last_12_months') return 'vs last year';
  if (key === 'this_month' || key === 'last_month') return 'vs previous month';
  return 'vs previous period';
}
