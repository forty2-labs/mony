# In-browser demo with mocked data

## Intent

Prospective clients should be able to click "Try the demo" and use the real mony app with a year of
fictional data, adding, editing and deleting freely, without an account and without anything
touching Supabase. This replaces the earlier plan for a shared read-only demo account on production,
which was dropped because it needed a public password, database guards, a refresh job and
production setup. It also matches the standing product decision in CLAUDE.md: the demo uses
fictional data only and is never connected to the DB.

## Goals

- "Try the demo" on the landing hero and the sign-in page drops the visitor into the real app shell as
  "Alex", with a year of fictional data on every page.
- Everything works in the demo: create, edit and delete on expenses, income, categories, budgets,
  savings goals (including contributions), loans (including repayments) and subscriptions. CSV import
  loads into the demo data, settings changes stick, and export downloads the demo data.
- Changes live in memory for this tab only. A refresh gives fresh data and stays in the demo. Closing
  the tab ends it.
- In demo mode the app makes **no** requests to Supabase (REST, auth, RPC, functions) and none to
  Frankfurter.

## Non-goals

- Persisting demo changes (localStorage, sync, "save my demo").
- Changing the landing page's existing `#preview` section beyond reusing the shared data generator.
- Mocking at the Supabase-client or network level.
- Demo versions of account deletion and password change. These show "Not available in the demo".

## Anti-goals

- Any path by which a demo visitor reads or writes real data, or by which a real user's session or
  cached data shows up in the demo (or the other way round).
- The demo code or data shipping in the main bundle for real users.
- A data function that silently falls through to Supabase in demo mode because nobody wrote its demo
  version.
- Pages or hooks gaining demo-specific branches for data access. The switch happens at the `api.ts`
  layer only.

## Approaches

- **A. Swap at the `api.ts` layer (chosen).** Each feature gets a demo implementation of its exported
  async data functions, backed by an in-memory store, and each real function hands off to it when demo
  mode is on. This is plain TypeScript at the seam the app already has (`api.ts` for raw calls,
  `hooks.ts` for TanStack Query), so pages and hooks don't change and the demo logic is easy to
  unit-test. Trade-off: we write demo versions of about 45 functions, and any aggregates Postgres
  computes today must be re-implemented in JS.
- **B. Fake Supabase client.** Swap the client for one that answers `.from().select()…` from memory.
  `api.ts` would stay untouched, but we'd be re-implementing PostgREST filtering, joins, ordering and
  RPCs. That's brittle. Rejected.
- **C. Intercept network calls (MSW).** Same problem as B at the HTTP level, plus a service worker in
  production. Rejected.

## Design

### 1. Demo mode flag

- `src/features/demo/demoMode.ts` exports `isDemoMode(): boolean`, `enterDemo()` and `exitDemo()`.
- The flag is `sessionStorage['mony:demo'] = '1'`. It's per tab, survives a refresh and ends when the
  tab closes. If storage is blocked, fall back to an in-memory flag, which only lasts until the next
  refresh.
- `enterDemo()` sets the flag and navigates to `/`. `exitDemo()` clears the flag, resets the store,
  clears the TanStack Query cache and navigates to `/` (the landing page).

### 2. Fake sign-in

- When `isDemoMode()` is true, `AuthProvider` never calls `supabase.auth`. It provides a fixed fake
  `session`/`user`:
  - id `00000000-0000-4000-8000-0000000de300`
  - email `alex@demo.mony`
  - `user_metadata.display_name` `Alex`
  - `loading: false`
- In demo mode, `signOut()` calls `exitDemo()`.
- `signInWithPassword`, `signUpWithPassword`, `signInWithOtp`, `sendPasswordReset`, `verifyEmailLink`
  and `updatePassword` reject with "Not available in the demo".
- The existing "clear the query cache when the user changes" behaviour then also separates demo data
  from real data.
- The demo takes precedence for this tab even if a real session exists in storage. "Try the demo" is
  only offered to signed-out visitors (landing and sign-in pages), so this is an edge case.
- `useInactivityLogout` keeps working. It exits the demo after the demo profile's timeout.

### 3. The switch in `api.ts`

- For every exported **async** data function in `src/features/*/api.ts`,
  `src/features/fx/fxService.ts` (`fetchRateToBase`) and `src/features/settings/accountData.ts`
  (`exportAllData`, `deleteAccount`), the body starts with a delegation:
  `if (isDemoMode()) return (await loadDemo()).<feature>.<fn>(...args);`
  Factor this into a small helper so each site is one line.
- Pure helpers (`currentMonth`, `shiftMonth`, `monthLabel`, `monthToPeriod`,
  `normaliseTransferNames`, `monthlyEquivalent`, `downloadBlob`) are not delegated.
- `loadDemo()` is a cached dynamic `import('@/features/demo')`, so the demo store, generator and
  implementations are a separate chunk loaded only on entering the demo.
- **Type contract:** `src/features/demo/types.ts` defines `DemoApi`, one key per feature. Each value is
  `Pick<typeof import('@/features/<f>/api'), <its async data functions>>`. The demo module's export is
  typed as `DemoApi`, so a missing or mis-typed demo function fails `npm run typecheck`.
- A unit test enumerates each `api.ts` module's exported async functions and asserts each one is either
  in `DemoApi` or on an explicit "pure" allow-list. This catches a new real function added without a
  demo version.

### 4. In-memory store

- `src/features/demo/store.ts` holds plain arrays of the same row types as the real tables
  (`ExpenseRow`, `IncomeRow`, `CategoryRow`, `BudgetRow`, `SavingsGoalRow`, `LoanRow`,
  `SubscriptionRow`) and a `ProfileRow`.
- It's created lazily from the generator on first use and reset by `exitDemo()` and by a page reload.
- Ids come from `crypto.randomUUID()`. Timestamps are ISO strings. Soft deletes set `deleted_at`, and
  reads filter on it, the same as the real API.
- Returned rows are copies, so callers can't mutate the store by accident.

### 5. Demo implementations

- `src/features/demo/<feature>.ts` per feature implements the `DemoApi` slice against the store,
  matching the real functions' observable behaviour:
  - filters, sort orders and joined category refs (`ExpenseWithCategory` and similar) the pages rely
    on;
  - validation the database enforces that the UI relies on, such as positive amounts and the name
    uniqueness the UI surfaces;
  - money stored as two-decimal numbers, with `amount_base = round2(amount_original × exchange_rate)`.
- Specific rules:
  - **Dashboard (`fetchOverview`, `fetchExpenseHeatmap`):** re-implement `account_balance()` in JS
    from the store (read its SQL in `0003_security_hardening.sql` for the exact definition).
  - **Reports (`fetchReport`):** feed store rows into the existing pure `buildReport` in
    `reports/report.ts`.
  - **Savings `contribute` and loans `recordRepayment`:** mirror the RPCs' rules (bounds, status
    changes such as a loan becoming repaid), read from the RPC SQL.
  - **Budgets:** `upsertBudget`, `copyBudgets` (returns the number copied) and `spendByCategory`
    computed from the store.
  - **Import `bulkImport`:** inserts into the store and returns the same `BulkImportResult` shape. It
    never calls `supabase.auth.getUser()`.
  - **FX `fetchRateToBase`:** returns from a fixed rate table (GBP base; at least EUR, USD, PLN, CHF,
    JPY, plus any currencies the generator uses), so `CurrencyAmountField` auto-fills without
    touching the network. For unknown currencies it falls back to manual entry, as on a real FX
    failure.
  - **Profile:** `getProfile`/`updateProfile` against the store's profile. Settings changes therefore
    stick until refresh.
  - **Export (`exportAllData`):** builds the same export format from the store.
  - **Delete account (`deleteAccount`):** rejects. The settings UI shows "Not available in the demo"
    and disables the button.
- Any real-API error semantics the UI depends on (for example a category in use) are reproduced. When
  the builder finds one, they note it in the code.

### 6. Fictional data

- Move `src/features/landing/sampleData.ts` to `src/features/demo/generate.ts`.
- Extend it to produce full rows for every store table:
  - categories matching the sign-up trigger's defaults (names, colours, icons from
    `0002_seed_default_categories.sql`);
  - 12 months of expenses and income;
  - this month's and last month's budgets;
  - 3 savings goals;
  - 3 loans (lent/borrowed, one partly repaid);
  - 6 subscriptions;
  - profile with display name `Alex`, `internal_transfer_names = ['Alex Morgan']`.
- Output stays a pure function of `today` (deterministic, as now), relative to today so the current
  month is always populated up to today.
- The landing `#preview` imports from the new location. Its output must stay the same, guarded by a
  snapshot or equality test against the current generator for a fixed `today`.

### 7. UI

- **TryDemoButton** (`src/features/demo/TryDemoButton.tsx`): calls `enterDemo()`. It goes on the
  landing hero CTA row (styled like the hero's secondary button) and on the sign-in page in sign-in
  mode. It shows in every build and never touches Supabase.
- **DemoBanner** (`src/features/demo/DemoBanner.tsx`), mounted in `AppLayout` under `TestingBanner`
  when in demo mode. It isn't dismissible. Copy: "You're trying mony with sample data. Changes reset
  when you refresh." It has two buttons:
  - "Create your account": exits the demo, then goes to `/login?mode=signup`.
  - "Exit demo": calls `exitDemo()`.
- **Settings in demo mode:**
  - Delete account and any password or email controls are disabled with the title "Not available in
    the demo".
  - Everything else works against the store.
- No other page changes.

### 8. Tests

- **Unit (Vitest, node), per demo feature module:**
  - create, edit and delete round-trips;
  - the filters and sorts the pages use;
  - soft delete;
  - contribution and repayment rules;
  - `account_balance` parity on a fixed dataset (expected values computed by hand from the SQL
    definition);
  - budget copy and spend;
  - bulk import result;
  - export shape.
- **Contract:** the `DemoApi` coverage test (§3).
- **Generator:** deterministic for a fixed `today`, every table populated, the current month has rows
  dated up to `today`, and landing preview output is unchanged.
- **Isolation:** a test that, in demo mode, calls every `DemoApi` function with a stubbed `supabase`
  module and `fetch` that throw if touched. Proves "no requests" for the data layer.
- **Auth:** `AuthProvider` logic in demo mode is extracted into a pure helper where needed so the
  fake session and the signOut-exits-demo behaviour are unit-testable without a DOM.

## Constraints

- Imports via the `@/` alias, ordering by `npm run lint:fix`. Formatting by Prettier. Semantic theme
  tokens only. Icons via `Icon.tsx`.
- No database or migration changes, so `test:db`/`test:rls` are unaffected and must stay green.
- CI (format, lint, typecheck, unit, build) must pass.
- Retake `public/og-image.png` after the hero gains "Try the demo" (CLAUDE.md rule). This is left to
  the user.
- Update `CLAUDE.md` (a "Demo mode" paragraph: flag, `loadDemo` seam, the `DemoApi` contract and the
  rule that new `api.ts` functions need a demo version) and README (how to try the demo).

## Left to the builder

- The exact name and shape of the delegation helper.
- Banner and button styling details within the theme tokens.
- How each real-API error that the UI depends on is reproduced, noted in code where found.

## Open risks

- **Drift.** Demo behaviour can diverge from Postgres (e.g. `account_balance`, RPC rules). It's
  mitigated by the parity tests and by the contract test forcing a demo version for every new
  function, but subtle query semantics (ordering ties, date boundaries) can still differ.
- **Background token refresh.** The Supabase client is created at module load. If a real session is
  stored in this browser, it may still refresh that session's token in the background while this tab
  is in demo mode. That is an auth request about the real user, not demo data. It's accepted: "Try the
  demo" is only offered to signed-out visitors.
- **Big touch surface.** Every `api.ts` gains a one-line delegation. A mistake there affects real
  users, so each delegation must sit before any Supabase call and leave the real path unchanged.
