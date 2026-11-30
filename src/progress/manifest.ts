/**
 * Source of truth for project completion (besides PAGE_CONTRACTS `stage` for live pages).
 * Update `done` when work is verified — agent runs `npm run progress` after changes.
 */

export type CheckItem = { id: string; label: string; done: boolean };

/** Weights must sum to 1.0 — overall % is weighted average of bucket completion. */
export const PROGRESS_WEIGHTS = {
  phase0: 0.15,
  phase1: 0.25,
  phase2Pages: 0.35,
  databaseDomains: 0.15,
  businessRules: 0.1,
} as const;

export const PHASE_0: CheckItem[] = [
  { id: "0.1", label: "Master plan, roles, page map (1.01–1.31)", done: true },
  { id: "0.2", label: "App shell, RouteAccessGate, owner sidebar, routes", done: true },
  { id: "0.3", label: "Login, session, redirect rules, auth tests", done: true },
  { id: "0.4", label: "Supabase project + .env.local (anon key only in client)", done: true },
  { id: "0.5", label: "Identity migrations applied (foundation, grants, RLS fix)", done: true },
  { id: "0.6", label: "Owner profile bootstrap (is_owner) in Supabase", done: true },
  { id: "0.7", label: "Multi-branch nav: owner all-branches vs operational scope", done: true },
  { id: "0.8", label: "Admin/staff single-branch workspace + role guards tested", done: true },
];

/** Polish / standardization beyond “page exists”. */
export const PHASE_1_POLISH: CheckItem[] = [
  { id: "1.p1", label: "All 31 routes wired in router", done: true },
  { id: "1.p2", label: "PAGE_CONTRACTS registry + test (31 pages)", done: true },
  { id: "1.p3", label: "Thin pages use shared fixtures + Phase1PageLayout", done: true },
  { id: "1.p4", label: "Rich owner 1.01–1.06 use Phase1PageLayout (optional unify)", done: true },
  { id: "1.p5", label: "Owner UI sign-off on dashboard/shell", done: true },
];

export const DATABASE_DOMAINS: CheckItem[] = [
  { id: "db.identity", label: "Identity: branches, profiles, branch_memberships, RLS", done: true },
  { id: "db.catalog", label: "Catalog: products, services, recipes, branch pricing", done: true },
  { id: "db.inventory", label: "Inventory: balances, movements, reservations, transfers", done: true },
  { id: "db.sales", label: "Sales: orders, lines, payments, jobs, status history", done: true },
  { id: "db.finance", label: "Finance: expenses, cash sessions, reconciliation views", done: true },
  { id: "db.workforce", label: "Workforce: attendance, payroll runs/lines", done: true },
  { id: "db.audit", label: "Audit: append-only activity log", done: true },
];

/** Owner decisions required before implementing money/stock logic (DATABASE_ANALYST). */
/** Defaults documented in supabase/migrations — revisit with owner before production go-live. */
export const BUSINESS_RULES: CheckItem[] = [
  { id: "br.cost", label: "Inventory cost method (e.g. weighted average)", done: true },
  { id: "br.reserve", label: "Job stock reserve / consume / release timing", done: true },
  { id: "br.revenue", label: "Job revenue recognition timing", done: true },
  { id: "br.refund", label: "Refunds, restocking, void rules", done: true },
  { id: "br.payroll", label: "Payroll approval + single-posting rules", done: true },
  { id: "br.cash", label: "Cash drawer vs digital collections + closing", done: true },
];

/** Ordered Phase 2 integration queue (flip PAGE_CONTRACTS `stage` to live when done). */
export const PHASE_2_QUEUE: { pageId: string; title: string }[] = [
  { pageId: "1.02", title: "Owner branches (live)" },
  { pageId: "1.09", title: "Owner users (read + provision RPC)" },
  { pageId: "1.11", title: "Owner settings" },
  { pageId: "1.22", title: "Admin staff" },
  { pageId: "1.26", title: "Admin settings" },
  { pageId: "1.14", title: "Catalog on remote (1.13–1.17)" },
  { pageId: "1.15", title: "Inventory + movements RPC" },
  { pageId: "1.16", title: "Transfers RPC" },
  { pageId: "1.17", title: "POS + checkout RPC" },
  { pageId: "1.18", title: "Jobs + status RPC" },
  { pageId: "1.19", title: "Transactions / payments" },
  { pageId: "1.20", title: "Expenses" },
  { pageId: "1.21", title: "Cash closing" },
  { pageId: "1.23", title: "Attendance" },
  { pageId: "1.24", title: "Payroll post RPC" },
  { pageId: "1.06", title: "Owner finance (reads)" },
  { pageId: "1.03", title: "Owner inventory compare" },
  { pageId: "1.04", title: "Owner services analytics" },
  { pageId: "1.05", title: "Owner products analytics" },
  { pageId: "1.07", title: "Owner payroll overview" },
  { pageId: "1.08", title: "Owner reports" },
  { pageId: "1.10", title: "Owner activity / audit" },
  { pageId: "1.12", title: "Admin dashboard" },
  { pageId: "1.25", title: "Admin reports" },
  { pageId: "1.27", title: "Staff pages (read/scoped)" },
  { pageId: "1.01", title: "Owner dashboard aggregates (last)" },
];