import { useState } from 'react';
import { createPortal } from 'react-dom';

import { cn } from '../lib/cn';
import { Icon, type IconName } from './Icon';

/** Menu row height, for deciding whether the menu fits below the button. */
const MENU_ROW = 44;

export interface RowAction {
  icon: IconName;
  label: string;
  onClick: () => void;
  danger?: boolean;
}

/**
 * A list row's actions. With a mouse they're icon buttons revealed on row
 * hover (the row needs the `group` class); on touch screens, which can't
 * hover, a "⋯" button opens a labelled menu instead (rendered at the page
 * root, so no card's clipping or transform can move it).
 */
export function RowActions({ actions }: { actions: RowAction[] }) {
  // Where the menu sits, in viewport coordinates. It's fixed-positioned so a
  // list card's overflow clipping can't cut it off.
  const [pos, setPos] = useState<{ top?: number; bottom?: number; right: number } | null>(null);
  const open = pos != null;

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (open) return setPos(null);
    const r = e.currentTarget.getBoundingClientRect();
    const right = window.innerWidth - r.right;
    const height = actions.length * MENU_ROW + 8;
    // Keep clear of the bottom tab bar on phones.
    const roomBelow = window.innerHeight - r.bottom - 96;
    setPos(
      roomBelow >= height
        ? { top: r.bottom + 4, right }
        : { bottom: window.innerHeight - r.top + 4, right },
    );
  };

  return (
    <>
      <div className="hidden items-center gap-0.5 opacity-0 transition focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:flex">
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            onClick={a.onClick}
            title={a.label}
            aria-label={a.label}
            className={cn(
              'rounded-lg p-1.5 text-content-muted hover:bg-surface-2',
              a.danger ? 'hover:text-danger' : 'hover:text-content',
            )}
          >
            <Icon name={a.icon} size={16} />
          </button>
        ))}
      </div>

      <div className="shrink-0 [@media(hover:hover)]:hidden">
        <button
          type="button"
          onClick={toggle}
          aria-label="Actions"
          aria-haspopup="menu"
          aria-expanded={open}
          className="-mr-1.5 grid h-9 w-9 place-items-center rounded-full text-content-muted active:bg-surface-2"
        >
          <Icon name="ellipsis" size={18} />
        </button>
        {open
          ? createPortal(
              <>
                <div className="fixed inset-0 z-20" onClick={() => setPos(null)} />
                <div
                  role="menu"
                  style={{ top: pos.top, bottom: pos.bottom, right: pos.right }}
                  className="fixed z-30 w-44 overflow-hidden rounded-2xl border border-border bg-surface p-1 shadow-soft-lg"
                >
                  {actions.map((a) => (
                    <button
                      key={a.label}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setPos(null);
                        a.onClick();
                      }}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm active:bg-surface-2',
                        a.danger ? 'text-danger' : 'text-content',
                      )}
                    >
                      <Icon name={a.icon} size={16} />
                      {a.label}
                    </button>
                  ))}
                </div>
              </>,
              document.body,
            )
          : null}
      </div>
    </>
  );
}
