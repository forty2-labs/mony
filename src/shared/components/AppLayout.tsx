import { useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import { useInactivityLogout } from '@/features/auth/useInactivityLogout';
import { DemoBanner } from '@/features/demo/DemoBanner';

import { cn } from '../lib/cn';
import { useScrolled } from '../lib/useScrolled';
import { MobileTabBar, MobileTopBar } from './MobileNav';
import { Sidebar } from './Sidebar';
import { TestingBanner } from './TestingBanner';
import { Topbar } from './Topbar';

/** The authenticated app shell: persistent sidebar + topbar around the page. */
export function AppLayout() {
  useInactivityLogout();
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const scrolled = useScrolled(mainRef);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-bg">
      <TestingBanner />
      <DemoBanner />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <main ref={mainRef} className="flex-1 overflow-y-auto">
            {/* The headers float over the page, which leaves room for them below. */}
            <Topbar scrolled={scrolled} />
            <MobileTopBar scrolled={scrolled} />
            {/* No route transition: cached pages render at once, so a fade would only
                make a revisit look like a reload. */}
            <div
              className={cn(
                // Phones: 16px gutters and room for the bottom tab bar.
                'mx-auto px-4 pb-32 pt-[72px] lg:px-8 lg:pb-8 lg:pt-[78px]',
                // The dashboard uses the full width; other pages stay a readable column.
                location.pathname === '/' ? 'max-w-none' : 'max-w-6xl',
              )}
            >
              <Outlet />
            </div>
          </main>
        </div>
      </div>
      <MobileTabBar />
    </div>
  );
}
