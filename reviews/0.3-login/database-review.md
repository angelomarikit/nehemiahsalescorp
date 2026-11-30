# Database review — 0.3 Login

| Field | Value |
| --- | --- |
| Page ID | 0.3-login |
| Stage | foundation |
| Reviewer | Database analyst pass (same session) |

## Dependencies

Login reads `profiles` and `branch_memberships` after `auth.signInWithPassword`.

Migration `20251128160000_identity_foundation.sql` — **not applied** in this environment.

## Bootstrap (trusted SQL only)

After migration: create `auth.users` (Supabase dashboard), insert `profiles` with `is_owner` / memberships as appropriate. No client INSERT policies on memberships.

## Verdict

**PASS** dependency mapping. **BLOCKED** integration until migration applied and test users provisioned.