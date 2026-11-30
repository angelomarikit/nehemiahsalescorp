# Developer review — 0.2 Foundation

| Field | Value |
| --- | --- |
| Page ID | 0.2-foundation |
| Stage | foundation |
| Reviewer | Senior developer pass (same session; not an independent agent) |

## Scope

Shared React app, route guards, auth context, Supabase client, navigation shell, placeholder routes, identity migration file (not applied).

## Changed / added files (summary)

- Tooling: `package.json`, Vite, Tailwind 4, ESLint, Vitest, TypeScript configs
- App: `src/app/**`, `src/lib/**`, `src/types/**`, `src/styles/tokens.css`
- Supabase: `supabase/migrations/20251128160000_identity_foundation.sql`
- Env: `.env.example`, `.gitignore`

## Implementation summary

- `evaluateRouteAccess` centralizes signed-out, wrong role, owner branch selection, and staff POS/jobs permission checks.
- Supabase client throws if env missing; no service-role key in repo.
- `src/types/database.ts` marked hand-written / unverified until `supabase gen types` after migration apply.
- Business pages are placeholders only.

## Test commands and results

```
npm run test     → 7 passed (permissions.test.ts)
npm run typecheck → exit 0
npm run lint      → 0 errors, 2 react-refresh warnings (context hooks)
npm run build     → exit 0, dist produced
```

## Authorization evidence

- Browser: `/owner/dashboard` redirects to `/login` when unauthenticated.
- Unit tests cover owner branch requirement and staff POS permission.

## Migration dependency

`supabase/migrations/20251128160000_identity_foundation.sql` — **not applied**; live auth/session load **unverified**.

## Known issues

- ESLint warnings on `useAuth` / `useBranch` export pattern (acceptable for foundation).
- `npm audit` reports dependency advisories; not triaged in 0.2.

## Verdict

**PASS** for Phase 0.2 code and automated checks. Live Supabase integration **BLOCKED** until user applies migration and configures `.env`.