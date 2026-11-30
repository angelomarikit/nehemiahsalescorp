import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const migrationPath = resolve(
  process.cwd(),
  "supabase/migrations/20251129230000_go_live_rpcs.sql",
);

describe("go-live migration contract", () => {
  const sql = readFileSync(migrationPath, "utf8");

  it("defines transactional RPCs", () => {
    for (const fn of [
      "owner_branch_summary",
      "record_expense",
      "checkout_order",
      "complete_stock_transfer",
      "post_payroll_run",
      "owner_assign_membership",
    ]) {
      expect(sql).toContain(`public.${fn}`);
    }
  });

  it("documents business rules file", () => {
    const rules = readFileSync(resolve(process.cwd(), "docs/BUSINESS_RULES.md"), "utf8");
    expect(rules).toContain("checkout_order");
    expect(rules).toContain("complete_job_order");
    expect(rules).toContain("post_payroll_run");
  });
});