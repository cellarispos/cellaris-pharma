# Cellaris Pharmacy

Offline-first pharmacy POS for Pakistani medical stores: batch and expiry tracking, FEFO billing,
2D-code stock receiving, supplier and customer (baki) ledgers. Same stack as Cellaris POS:
Electron + electron-vite, React 18, TypeScript (strict), Zustand, Zod, decimal.js.

**Phase 1 (this repo now): frontend.** The renderer runs on an in-memory mock API, so screens can be
built, reviewed and tested before the main process and SQLite exist.

## Run

```bash
npm install            # set ELECTRON_SKIP_BINARY_DOWNLOAD=1 if you only need the browser preview
npm run dev:web        # renderer alone in the browser at http://localhost:5180 (any 4-digit PIN)
npm run dev            # the Electron app
npm run check          # typecheck + lint + unit tests + web build
```

## Layout

```
src/
  shared/                     used by main and renderer
    core/money.ts             money as integer paisa, formatting (decimal.js)
    core/time.ts              PKT dates (UTC+5), month-end expiry
    pharmacy/units.ts         box → strip → tab ladders, loose-unit pricing
    pharmacy/fefo.ts          first-expiry-first-out batch allocation
    pharmacy/expiry.ts        expiry buckets (expired / 30 / 90 / 180 days)
    pharmacy/barcode-2d.ts    GS1 DataMatrix parser (GTIN, expiry, batch, serial)
    pharmacy/medicine-search.ts  brand / salt ranking for the billing search
    contracts/*.ts            zod schemas + types; api.ts = every IPC channel
  main/ preload/              Electron shell (IPC handlers come in phase 2)
  renderer/
    app/                      shell, sidebar, topbar, login, navigation store, hotkeys
    components/ui/            Button, Card, KpiCard, Field, Dialog, Segmented/Tabs, Badge, states, toast
    components/pharmacy/      ExpiryBadge, ScheduleBadge
    services/                 call("channel", input) → window.pharmacy or the mock API
    modules/<screen>/         one folder per screen
tests/unit/                   vitest, pure logic only
```

## Screens

| Screen | Status |
|---|---|
| Login, Dashboard (KPIs, sales trend chart, expiring, dues, low stock) | Built |
| Billing (search by brand/salt, strip/tab/box units, FEFO batch, discount, Rx note, cash/card/wallets/baki, F2 / F9) | Built |
| Medicines (list, search, add/edit with packing ladder) | Built |
| Batch stock (filters, movement log) | Built |
| Receive stock (2D scan fills batch + expiry, short-expiry warning, margin) | Built |
| Expiry (0–30, 31–90, 3–6 months, expired; suggested action) | Built |
| Returns (customer return against a bill, return to supplier as credit note) | Built |
| Count & adjust (rack-wise count, reasons, owner approval for big losses) | Built |
| Suppliers (ledger, rate compare, record payment) | Built |
| Customers (baki ledger, receive payment, WhatsApp reminder) | Built |
| Reports (sales, profit, payment methods, staff, top medicines, companies) | Built |
| Data import (match columns, check rows, import) | Built |
| Settings (store, receipt & printers, stock rules, staff, backup) | Built |
| Rx records (V2), Reorder suggestions (V3) | Built (preview) |

All screens run on mock data in the browser (`npm run dev:web`); the desktop app will connect them to the local database.

Rules for contributors are in [AGENTS.md](AGENTS.md).
