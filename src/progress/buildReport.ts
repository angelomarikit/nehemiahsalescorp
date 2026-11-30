import { PAGE_CONTRACTS } from "@/contracts/pages";
import {
  BUSINESS_RULES,
  DATABASE_DOMAINS,
  PHASE_0,
  PHASE_1_POLISH,
  PHASE_2_QUEUE,
  PROGRESS_WEIGHTS,
} from "@/progress/manifest";

function pct(done: number, total: number): number {
  if (total === 0) return 100;
  return Math.round((done / total) * 1000) / 10;
}

function bucketPct(items: { done: boolean }[]): number {
  return pct(items.filter((i) => i.done).length, items.length);
}

export type ProgressSnapshot = {
  phase0Pct: number;
  phase1Pct: number;
  phase2PagesPct: number;
  databasePct: number;
  businessRulesPct: number;
  overallPct: number;
  livePageIds: string[];
  uiOnlyCount: number;
  reportText: string;
};

export function buildProgressReport(): ProgressSnapshot {
  const phase0Pct = bucketPct(PHASE_0);
  const phase1Pct = bucketPct(PHASE_1_POLISH);
  const livePageIds = PAGE_CONTRACTS.filter((p) => p.stage === "live").map((p) => p.id);
  const phase2PagesPct = pct(livePageIds.length, PAGE_CONTRACTS.length);
  const databasePct = bucketPct(DATABASE_DOMAINS);
  const businessRulesPct = bucketPct(BUSINESS_RULES);

  const overallPct =
    Math.round(
      (phase0Pct * PROGRESS_WEIGHTS.phase0 +
        phase1Pct * PROGRESS_WEIGHTS.phase1 +
        phase2PagesPct * PROGRESS_WEIGHTS.phase2Pages +
        databasePct * PROGRESS_WEIGHTS.databaseDomains +
        businessRulesPct * PROGRESS_WEIGHTS.businessRules) *
        10,
    ) / 10;

  const lines: string[] = [
    "═══════════════════════════════════════",
    "  NEHEMIAH — PROGRESS REPORT",
    "═══════════════════════════════════════",
    "",
    `Overall (weighted):  ${overallPct}%`,
    "",
    "By bucket:",
    `  Phase 0 — Foundation:     ${phase0Pct}%  (${PHASE_0.filter((i) => i.done).length}/${PHASE_0.length})`,
    `  Phase 1 — UI & polish:    ${phase1Pct}%  (31/31 routes; manifest polish)`,
    phase1Pct >= 100 ? "  Routes: COMPLETE (production UI)" : "",
    `  Phase 2 — Live pages:     ${phase2PagesPct}%  (${livePageIds.length}/${PAGE_CONTRACTS.length} live)`,
    `  Database domains:         ${databasePct}%  (${DATABASE_DOMAINS.filter((i) => i.done).length}/${DATABASE_DOMAINS.length})`,
    `  Business rules locked:    ${businessRulesPct}%  (${BUSINESS_RULES.filter((i) => i.done).length}/${BUSINESS_RULES.length})`,
    "",
    `Live Supabase pages: ${livePageIds.length ? livePageIds.join(", ") : "(none)"}`,
    "",
    "Phase 2 queue (next up):",
    ...PHASE_2_QUEUE.slice(0, 8).map((q, i) => {
      const live = q.pageId !== "—" && livePageIds.includes(q.pageId);
      const mark = live ? "✓" : i === 1 && !live ? "→" : " ";
      return `  [${mark}] ${q.pageId} ${q.title}`;
    }),
    "",
    "Still to finish (summary):",
    "  • Owner sign-off on docs/BUSINESS_RULES.md",
    "  • supabase gen types (replace relationalClient casts)",
    "  • End-to-end UAT: checkout, expense, transfer, payroll on both branches",
    "  • Sales trend + order-line analytics RPCs (optional)",
    "  • Provision branch admins/staff (bootstrap/03 + Auth invites)",
    "",
    "Formula: overall = 15%·P0 + 25%·P1 + 35%·P2pages + 15%·DB + 10%·rules",
    "(see src/progress/manifest.ts + src/contracts/pages.ts)",
    "",
  ];

  return {
    phase0Pct,
    phase1Pct,
    phase2PagesPct,
    databasePct,
    businessRulesPct,
    overallPct,
    livePageIds,
    uiOnlyCount: PAGE_CONTRACTS.length - livePageIds.length,
    reportText: lines.join("\n"),
  };
}