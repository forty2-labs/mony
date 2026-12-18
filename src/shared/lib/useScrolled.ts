import { type RefObject, useEffect, useState } from 'react';

/**
 * Whether `ref`'s scroll container has left the top. Separate on/off points
 * stop it flickering when a scroll comes to rest right on the threshold.
 */
export function useScrolled(ref: RefObject<HTMLElement | null>, on = 24, off = 8): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScrolled((s) => (s ? el.scrollTop > off : el.scrollTop > on));
    update();
    el.addEventListener('scroll', update, { passive: true });
    return () => el.removeEventListener('scroll', update);
  }, [ref, on, off]);
  return scrolled;
}
