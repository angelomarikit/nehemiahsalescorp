# Database review — 1.01 Owner dashboard

| Field | Value |
| --- | --- |
| Page ID | 1.01 |
| Route | `/owner/dashboard` |
| Stage | UI |
| Reviewer | Database analyst pass (same session; not independent) |

## Contract summary (`src/types/ownerDashboard.ts`)

Read model aggregates: KPI metrics, branch trend series, branch performance cards, category mix, top services, overview stats, alerts, quick actions.

## Dependencies (Phase 2 — not built)

- Sales/orders lines, payments, refunds (net/gross).
- Expenses (operating).
- Inventory valuation snapshot.
- Job orders (pending counts).
- Staff counts, branch metadata.
- Report RPCs with `security_invoker` and owner-only grants.

## Migration status

No new SQL for 1.01 UI. Identity migration from 0.2 still **unapplied** on live Supabase.

## Verdict

**PASS (contract documented)** for Phase 1. **BLOCKED (integration)** — dashboard must not be treated as financial source of truth until Phase 2 RPCs/views exist and RLS is tested.