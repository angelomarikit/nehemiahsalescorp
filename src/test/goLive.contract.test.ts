import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const migrationPath = resolve(
  process.cwd(),
  "supabase/migrations/20251129230000_go_live_rpcs.sql",
);
const recordExpenseFixPath = resolve(
  process.cwd(),
  "supabase/migrations/20251222100000_record_expense_date_fix.sql",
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

  it("defines delete_expense migration", () => {
    const sql = readFileSync(
      resolve(process.cwd(), "supabase/migrations/20251223130000_delete_expense.sql"),
      "utf8",
    );
    expect(sql).toContain("delete_expense");
    expect(sql).toContain("branch not allowed");
  });

  it("defines update_expense migration", () => {
    const sql = readFileSync(
      resolve(process.cwd(), "supabase/migrations/20251223140000_update_expense.sql"),
      "utf8",
    );
    expect(sql).toContain("update_expense");
    expect(sql).toContain("branch not allowed");
  });

  it("record_expense fix coalesces null expense date", () => {
    const sql = readFileSync(recordExpenseFixPath, "utf8");
    expect(sql).toContain("coalesce(p_expense_date, current_date)");
  });
});