import type { ReactNode } from 'react';

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col items-start gap-4 pt-2 sm:flex-row sm:items-end sm:justify-between lg:mb-4 lg:pt-4">
      <div>
        <h1 className="text-[1.875rem] font-medium leading-[38px] tracking-[-0.025em]">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-content-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
