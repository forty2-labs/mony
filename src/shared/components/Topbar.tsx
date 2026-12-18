import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

import { ThemeToggle } from '@/shared/theme/ThemeToggle';

import { cn } from '../lib/cn';
import { FloatingHeader, HEADER_SPRING } from './FloatingHeader';
import { Icon } from './Icon';

/**
 * Desktop top bar: a global search box that jumps to the Expenses list with
 * the query pre-applied, plus the theme control. Flat at the top of the page;
 * a floating pill in the middle once it scrolls.
 */
export function Topbar({ scrolled }: { scrolled: boolean }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = q.trim();
    navigate(trimmed ? `/expenses?q=${encodeURIComponent(trimmed)}` : '/expenses');
  };

  return (
    <FloatingHeader
      scrolled={scrolled}
      className="hidden lg:block"
      gutter={{ x: 'px-8', top: 'pt-5' }}
    >
      <motion.form
        layout
        transition={HEADER_SPRING}
        onSubmit={submit}
        className={cn('relative', scrolled ? 'w-72' : 'w-full max-w-[400px]')}
      >
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-content-muted">
          <Icon name="search" size={18} />
        </span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search expenses…"
          className={cn(
            'input h-[42px] pl-11 transition-colors',
            scrolled && 'border-transparent bg-surface-2/70',
          )}
          aria-label="Search expenses"
        />
      </motion.form>
      <motion.div layout transition={HEADER_SPRING}>
        <ThemeToggle />
      </motion.div>
    </FloatingHeader>
  );
}
