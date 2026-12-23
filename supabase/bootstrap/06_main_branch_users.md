# Supplies & Production main branch admins

If login shows **Invalid login credentials**, the Auth user does not exist yet (or the password is wrong). Create the users first (steps below), then link memberships.

1. Apply migrations: `supabase db push` (creates `NEHEMIAH-SUPPLIES-MAIN` and `NEHEMIAH-PRODUCTION-MAIN`).

### Manual login setup (Dashboard)

Supabase → **Authentication** → **Users** → **Add user** → **Create new user**:

| Email | Password (example) |
|-------|----------------------|
| `supplies.main@nehemiahsales.com` | your chosen password |
| `production.main@nehemiahsales.com` | your chosen password |

Enable **Auto Confirm User**. Then run `06_link_main_branch_users_by_email.sql` in the SQL Editor.

2. **Option A — provision script** (recommended):

   In `.env.local`:

   - `SUPABASE_SERVICE_ROLE_KEY`
   - Optional: `PROVISION_SUPPLIES_EMAIL`, `PROVISION_PRODUCTION_EMAIL`, `PROVISION_DEFAULT_PASSWORD`

   Run: `npm run provision:main-branch-users`

3. **Option B — manual Auth + SQL**

   Create users in Supabase Auth, edit emails in `06_link_main_branch_users_by_email.sql` if needed, run that script in SQL Editor.

| Branch | Code | Default email | Sidebar profile |
|--------|------|---------------|-----------------|
| Supplies Main | `NEHEMIAH-SUPPLIES-MAIN` | `supplies.main@nehemiahsales.com` | `adminNav: supplies` |
| Production Main | `NEHEMIAH-PRODUCTION-MAIN` | `production.main@nehemiahsales.com` | `adminNav: production` |

Super Admin `admin@nehemiahsales.com` sees all active branches in the operational branch picker after migration (no extra owner membership).