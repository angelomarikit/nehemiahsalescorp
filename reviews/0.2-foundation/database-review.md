# Database review — 0.2 Foundation

| Field | Value |
| --- | --- |
| Page ID | 0.2-foundation |
| Stage | foundation (schema authored, not deployed) |
| Reviewer | Database analyst pass (same session; not an independent agent) |

## Schema / contracts reviewed

Migration: `supabase/migrations/20251128160000_identity_foundation.sql`

| Entity | Purpose |
| --- | --- |
| `branches` | Expandable branches; seeds `NVSU-BAYOMBONG`, `NVSU-BAMBANG` by stable code |
| `profiles` | `is_owner` flag; linked to `auth.users` |
| `branch_memberships` | `app_role`, `permissions` jsonb for staff POS/jobs |
| `is_app_owner()` | SECURITY DEFINER helper for RLS |
| `allowed_branch_ids()` | Owner all branches ∪ active memberships |

## Policy matrix (intended)

| Table | anon | authenticated select | authenticated write |
| --- | --- | --- | --- |
| `branches` | deny | active branches | none (bootstrap/RPC later) |
| `profiles` | deny | self or owner | self update; cannot escalate `is_owner` |
| `branch_memberships` | deny | self, owner, branch admin same branch | none in this migration |

## Integration status

| Check | Result |
| --- | --- |
| Migration applied to live Supabase | **Not run** — BLOCKED |
| RLS cross-branch denial tests | **Not run** — BLOCKED |
| Generated types from live DB | **Not run** — hand-written types only |

## Integrity notes

- `branch_memberships` disallows active `owner` role rows; global owner uses `profiles.is_owner`.
- No client insert policies on memberships — aligns with server-controlled roles (D-05).
- Staff permissions stored in jsonb; app parses `pos` / `jobs` booleans only.

## Findings

| Severity | Finding |
| --- | --- |
| High (until verified) | Migration not executed; RLS untested in a real project. |
| Medium | Profile bootstrap trigger for new `auth.users` not included — first users need trusted SQL/bootstrap. |
| Low | Owner oversight of all profile rows may need tightened policies in users page (Phase 2). |

## Verification SQL (after apply)

```sql
select code, name from public.branches order by code;
select tablename, rowsecurity from pg_tables where schemaname = 'public';
```

## Verdict

**PASS (migration review)** for Phase 0.2 identity scope. **BLOCKED (integration)** — do not treat production security as verified until migration is applied and policy tests are run with real roles.