# UI review — 0.3 Login

| Field | Value |
| --- | --- |
| Page ID | 0.3-login |
| Route | `/login` |
| Stage | foundation |
| Reviewer | UI architect pass (same session; not independent) |

## Layout

- Split view: navy brand panel (lg+), centered sign-in card.
- Matches hybrid navy / light workspace tokens; no mockup screenshot backgrounds.

## States

| State | Implemented |
| --- | --- |
| Missing Supabase env | Amber banner, disabled form |
| Validation (empty fields) | Inline alert |
| Auth error | Red alert |
| Submitting | Button disabled, “Signing in…” |

## Viewport evidence

- Desktop: `/login` loaded in browser 2026-11-29.

## User acceptance

**Pending owner approval** — agent does not approve.

## Verdict

**PASS (foundation-scoped)** pending owner review.