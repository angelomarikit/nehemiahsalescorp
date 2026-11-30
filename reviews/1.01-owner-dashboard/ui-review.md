# UI review — 1.01 Owner dashboard

| Field | Value |
| --- | --- |
| Page ID | 1.01 |
| Route | `/owner/dashboard` (preview: `/preview/owner/dashboard`) |
| Stage | **UI** (Phase 1 fixtures) |
| Reference | `public/brand/reference-super-admin-dashboard.jpg` |
| Reviewer | UI architect pass (same session; not independent) |

## Coverage

- Super Admin sidebar structure, gradient active Dashboard link, management section, profile footer.
- Header banner with date control, notification/help/avatar controls.
- KPI row, sales trend, branch cards, insight tabs, category donut, top services table, right-rail widgets.

## Viewport evidence

| Viewport | Evidence |
| --- | --- |
| Desktop | `http://localhost:5173/preview/owner/dashboard` — browser snapshot 2026-11-29 (full layout, 99 a11y nodes). |
| Tablet 768 | Not captured |
| Mobile 390 | Right rail hidden below `xl`; main grid stacks — not screenshot-verified |

## Findings

| Severity | Finding |
| --- | --- |
| Medium | Original company logo asset not supplied; sidebar uses `NSS` monogram placeholder. |
| Medium | Non-active insight tabs show placeholder panel only (`products`, `transactions`, etc.). |
| Low | Job Orders nav badge labeled `preview`, not a numeric count (per data rules). |
| Low | Welcome copy uses generic “Owner”, not a personal name from the mockup. |

## Correction (2026-11-29)

Initial build incorrectly used `reference-super-admin-dashboard.jpg` as a **CSS header background** (embedded full mockup screenshot). That caused overlapping UI. Fixed: white top bar + welcome card with CSS-only print motif. Reference image is for human comparison only.

## User acceptance

**Not approved by the owner.** Agent role reviews are **not** owner sign-off and **not** independent agent reviews.

## Verdict

**FAIL → rework applied** on header/background. Re-review requested from owner after viewing `/preview/owner/dashboard`. Not Phase 2 live integration PASS.