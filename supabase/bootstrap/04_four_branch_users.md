# Four branch accounts (Bayombong + Bambang)

Run: `npm run provision:branch-users` (needs `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`).

| Role           | Branch            | Email                                      |
| -------------- | ----------------- | ------------------------------------------ |
| Branch admin   | NVSU-BAYOMBONG    | `admin.bayombong@nehemiahsales.com`        |
| Branch admin   | NVSU-BAMBANG      | `admin.bambang@nehemiahsales.com`          |
| Staff          | NVSU-BAYOMBONG    | `staff.bayombong@nehemiahsales.com`        |
| Staff          | NVSU-BAMBANG      | `staff.bambang@nehemiahsales.com`          |

Staff permissions: `pos`, `jobs`, `catalog` = true.

Default password: `nehemiahsales123` (override with `PROVISION_DEFAULT_PASSWORD` in `.env.local` if needed).