# Developer review — 0.3 Login

| Field | Value |
| --- | --- |
| Page ID | 0.3-login |
| Stage | foundation |
| Reviewer | Senior developer pass (same session) |

## Scope

- `LoginPage` replaces stub
- `signInWithPassword` on `AuthContext`
- `resolvePostLoginRedirect` / `sanitizeReturnPath`
- `LoginStub.tsx` removed

## Tests

```
npm run test → 11/11 passed (includes redirect.test.ts)
npm run typecheck → pass
npm run build → pass
```

## Security

- Open-redirect blocked via `sanitizeReturnPath`
- Post-login path re-checked with `evaluateRouteAccess`
- No service-role key in client
- Unprovisioned users signed out after failed membership check

## Live auth (2026-11-29 update)

- Owner confirmed `.env.local` + identity migration applied.
- Browser: `/login` form enabled (Vite env OK).
- CLI probe: anon `branches` select → `permission denied for table branches` → apply `20251128161000_identity_table_grants.sql`.
- Full sign-in not executed by agent (no user credentials in session).

## Verdict

**PASS** code-level. Live sign-in **pending** grants migration + `profiles` row for Auth user (owner acceptance recorded).