# AGENTS.md: how we build Cellaris Pharmacy

Adapted from Cellaris POS. These rules apply to humans and AI agents alike.

## Non-negotiables
- **Money is an integer number of paisa.** Use `src/shared/core/money.ts`; never do arithmetic on float rupees.
- **Time is PKT (Asia/Karachi, UTC+5).** Use `src/shared/core/time.ts`; never slice `toISOString()` for "today".
- **Stock is counted in base units** (tab, cap, btl…). Convert with `src/shared/pharmacy/units.ts`; price loose
  units from the pack price (`priceForBaseUnits`) so totals never drift.
- **Never sell expired or quarantined stock.** Batches leave by FEFO (`allocateFefo`); the main process
  re-checks every sale.
- **Contract first.** Shapes live in `src/shared/contracts` as zod schemas; every renderer→main call is a
  channel in `PharmacyApi` (`domain:action-kebab`), validated in main.
- No schema/migration work without the owner's approval.

## Code quality
- TypeScript strict, zero `any` (lint error). Small pure helpers with unit tests.
- Files `kebab-case.ts`, components `PascalCase.tsx`, hooks `useCamelCase.ts`, booleans `is/has/can/should`,
  zod schemas end in `Schema`, constants `UPPER_SNAKE_CASE`, no magic numbers.
- Reuse the UI kit (`components/ui`) and theme classes (`styles/theme.css`). No new one-off inline layouts.

## UI rules
- Works from 1024×720 to 2560×1440 with no page-level horizontal scroll; wide tables scroll inside their card.
- Lead with a one-line plain summary, then 3–4 numbers, then detail. Everyday words ("baki", "owes you").
- Colour means: green good, amber watch, red act, always with a text label.
- Every screen handles loading, empty and error states; errors are short and friendly.
- Keyboard first at the counter: F2 new bill, F9 take payment, Enter adds the highlighted medicine, Esc closes.

## Before a PR
```bash
npm run check
```
Then open each changed screen (`npm run dev:web`) and do the job start to finish like a shop owner,
including wrong input, Esc/Cancel and the smallest window. Say what you did not test.
