import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

import { useAuth } from '@/features/auth/AuthProvider';
import type { ExpenseInput } from '@/features/expenses/api';
import { ExpenseFormModal } from '@/features/expenses/ExpenseFormModal';
import { useExpenseMutations } from '@/features/expenses/hooks';
import { ThemeToggle } from '@/shared/theme/ThemeToggle';

import { cn } from '../lib/cn';
import { NAV_ITEMS } from '../navigation';
import { FloatingHeader, HEADER_SPRING } from './FloatingHeader';
import { Icon, type IconName } from './Icon';
import { LogoMark, Wordmark } from './Logo';
import { useToast } from './Toast';

/** Pages with their own tab; everything else lives under "More". */
const TABBED = new Set(['/', '/expenses', '/budgets']);
const MORE_ITEMS = NAV_ITEMS.filter((i) => !TABBED.has(i.to));

/** The signed-in user's initial, for the avatar. */
function useInitial(): string {
  const { user } = useAuth();
  const name = user?.user_metadata?.display_name || user?.email || '?';
  return String(name).trim().charAt(0).toUpperCase();
}

/**
 * Phone/tablet header: logo and an avatar that opens Settings. Flat at the
 * top of the page; a floating pill in the middle once it scrolls.
 */
export function MobileTopBar({ scrolled }: { scrolled: boolean }) {
  const initial = useInitial();
  return (
    <FloatingHeader scrolled={scrolled} className="lg:hidden" gutter={{ x: 'px-4', top: 'pt-4' }}>
      <motion.div layout transition={HEADER_SPRING}>
        <Link to="/" className="flex items-center gap-2.5 pl-0.5" aria-label="mony home">
          <LogoMark size={scrolled ? 32 : 36} />
          <Wordmark className="text-[19px]" />
        </Link>
      </motion.div>
      <motion.div layout transition={HEADER_SPRING} className={cn(scrolled && 'ml-6')}>
        <Link
          to="/settings"
          aria-label="Settings"
          className={cn(
            'icon-badge text-sm font-semibold transition-[width,height]',
            scrolled ? 'h-8 w-8' : 'h-9 w-9',
          )}
        >
          {initial}
        </Link>
      </motion.div>
    </FloatingHeader>
  );
}

function Tab({ to, icon, label }: { to: string; icon: IconName; label: string }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        cn(
          'flex w-14 flex-col items-center gap-1 text-xs font-medium transition-colors',
          isActive ? 'text-content' : 'text-content-muted',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon name={icon} size={22} className={isActive ? 'text-content' : 'text-brand-2'} />
          {label}
        </>
      )}
    </NavLink>
  );
}

/**
 * Phone/tablet navigation: four tabs around a round Quick add button. "More"
 * opens a sheet with the remaining pages, the theme and sign-out.
 */
export function MobileTabBar() {
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const [quickAdd, setQuickAdd] = useState(false);
  const { create } = useExpenseMutations();
  const toast = useToast();

  // Following a link in the sheet closes it.
  useEffect(() => setMoreOpen(false), [location.pathname]);

  const inMore = MORE_ITEMS.some((i) => location.pathname.startsWith(i.to));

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
    <>
      <nav
        aria-label="Primary"
        data-print-hide
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <div className="mx-auto flex h-[68px] max-w-md items-center justify-between px-5">
          <Tab to="/" icon="dashboard" label="Home" />
          <Tab to="/expenses" icon="expenses" label="Expenses" />
          <button
            type="button"
            onClick={() => setQuickAdd(true)}
            aria-label="Quick add expense"
            className="grid h-12 w-12 place-items-center rounded-full bg-brand text-brand-fg shadow-soft transition active:scale-95"
          >
            <Icon name="plus" size={22} />
          </button>
          <Tab to="/budgets" icon="budgets" label="Budgets" />
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            className={cn(
              'flex w-14 flex-col items-center gap-1 text-xs font-medium transition-colors',
              inMore || moreOpen ? 'text-content' : 'text-content-muted',
            )}
          >
            <Icon
              name="ellipsis"
              size={22}
              className={inMore || moreOpen ? 'text-content' : 'text-brand-2'}
            />
            More
          </button>
        </div>
      </nav>

      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />

      <ExpenseFormModal
        open={quickAdd}
        onClose={() => setQuickAdd(false)}
        onSubmit={handleQuickAdd}
        saving={create.isPending}
      />
    </>
  );
}

/** Bottom sheet with the pages that don't have a tab. */
function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, signOut } = useAuth();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <motion.div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="More"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-x-0 bottom-0 rounded-t-3xl border-t border-border bg-surface px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 shadow-soft-lg"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border" />
            <nav className="grid grid-cols-3 gap-2">
              {MORE_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'flex flex-col items-center gap-2 rounded-2xl px-2 py-3 text-xs font-medium transition',
                      isActive ? 'bg-brand text-brand-fg' : 'bg-surface-2/60 text-content',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          'grid h-10 w-10 place-items-center rounded-full',
                          isActive ? 'text-badge-fg' : 'bg-surface text-brand-2',
                        )}
                      >
                        <Icon name={item.icon} size={20} />
                      </span>
                      {item.label}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
              <span className="text-sm text-content-muted">Theme</span>
              <ThemeToggle />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="min-w-0 truncate text-xs text-content-muted">{user?.email}</span>
              <button
                type="button"
                onClick={() => void signOut()}
                className="btn-ghost shrink-0 px-3 py-2 text-danger"
              >
                <Icon name="logout" size={16} />
                Sign out
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
