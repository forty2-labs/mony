import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

import { cn } from '../lib/cn';

/** Springy, but settles quickly enough not to lag behind a scroll. */
export const HEADER_SPRING = { type: 'spring', stiffness: 420, damping: 36, mass: 0.8 } as const;

/**
 * A header that sits flat across the top of the page, then lifts into a
 * floating pill in the middle once the page scrolls. It overlays the content
 * (the page reserves room for it), so the change never shifts the layout.
 * Children animate between the two layouts; give them `layout` too.
 */
export function FloatingHeader({
  scrolled,
  className,
  gutter,
  children,
}: {
  scrolled: boolean;
  /** Visibility, e.g. the breakpoint it shows at. */
  className?: string;
  /** Padding around the flat header, e.g. `px-8 pt-5`; the pill keeps the sides. */
  gutter: { x: string; top: string };
  children: ReactNode;
}) {
  return (
    <div className={cn('pointer-events-none sticky top-0 z-30 h-0', className)}>
      <div
        className={cn(
          'absolute inset-x-0 top-0 flex justify-center transition-[padding] duration-300',
          gutter.x,
          scrolled ? 'pt-3' : gutter.top,
        )}
      >
        <motion.header
          layout
          transition={HEADER_SPRING}
          // Set as a style so framer keeps the corners round while it scales.
          style={{ borderRadius: 9999 }}
          className={cn(
            'pointer-events-auto flex items-center border transition-[background-color,border-color,box-shadow] duration-300',
            scrolled
              ? 'gap-3 border-border bg-surface/80 p-1.5 shadow-soft-lg backdrop-blur-xl backdrop-saturate-150'
              : 'w-full justify-between gap-3 border-transparent',
          )}
        >
          {children}
        </motion.header>
      </div>
    </div>
  );
}
