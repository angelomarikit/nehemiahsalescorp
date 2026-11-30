# Nehemiah project progress

**Phase 1:** **COMPLETE** (31 UI pages). **Live Supabase:** **1.02** branches, **1.09** users (after RPC migration).

**Connect check:** `npm run supabase:check` · **CLI:** `supabase link --project-ref hrunkoqlbhxdfxtvjodo`

**Quick status:** Say **`progress`** in Cursor chat, or run:

```bash
npm run progress
```

Numbers come from `src/progress/manifest.ts` + live page count in `src/contracts/pages.ts`.

## What “finished” means

| Track | Done when |
| --- | --- |
| **Phase 0** | Auth, shell, guards, identity migrations, owner bootstrap |
| **Phase 1** | All **31** pages routed with preview/fixtures; polish items in manifest |
| **Phase 2** | Each page `stage: "live"` — real Supabase reads/writes per contracts |
| **Database** | Seven domains migrated with RLS/RPCs (only **identity** today) |
| **Business rules** | Owner-approved decisions before money/stock/payroll logic |

**Overall %** is weighted: 15% P0 + 25% P1 + 35% P2 pages + 15% DB + 10% rules (see manifest).

## Super Admin / branches (product rule)

| Area | Behavior |
| --- | --- |
| `/owner/*` analytics | **All branches** — consolidated |
| Operational branch picker | **POS**, **Jobs**, **`/admin/*`** only |
| `profiles.is_owner` | All branches; no `branch_memberships` required |

## SQL reminder

If login/`branch_memberships` fails: grants `20251128161000` + RLS fix `20251128162000`.

## Maintainer

After each verified milestone, update `src/progress/manifest.ts` and `PAGE_CONTRACTS.stage` as appropriate, then `npm run progress`.