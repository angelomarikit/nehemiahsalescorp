import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Repo-level smoke: POS wires cart lines → checkout_order → stock RPCs in SQL.
 * Live DB smoke: npm run smoke:inventory (requires .env.local + optional SMOKE_* creds).
 */

describe("POS inventory deduction wiring (static smoke)", () => {
  const posSource = readFileSync(
    resolve(process.cwd(), "src/features/pos/PosPage.tsx"),
    "utf8",
  );
  const writesSource = readFileSync(
    resolve(process.cwd(), "src/lib/data/phase2/goLiveWrites.ts"),
    "utf8",
  );
  const consumptionSql = readFileSync(
    resolve(process.cwd(), "supabase/migrations/20251201120000_inventory_consumption.sql"),
    "utf8",
  );

  it("POS sends line items including line_type and ids to checkoutOrder", () => {
    expect(posSource).toContain("line_type: line.lineType");
    expect(posSource).toContain("product_id");
    expect(posSource).toContain("service_id");
    expect(posSource).toContain("inventory_item_id");
    expect(posSource).toMatch(/checkoutOrder\(\{[\s\S]*lines,/);
  });

  it("goLiveWrites passes p_lines to checkout_order RPC", () => {
    expect(writesSource).toContain('p_lines: params.lines ?? []');
    expect(writesSource).toContain('"checkout_order"');
  });

  it("checkout_order RPC deducts products and services in one transaction", () => {
    expect(consumptionSql).toContain("insert into public.order_lines");
    expect(consumptionSql).toContain("line_type = 'product'");
    expect(consumptionSql).toContain("apply_stock_delta");
    expect(consumptionSql).toContain("consume_for_service");
    expect(consumptionSql).toContain("'sale_product'");
    expect(consumptionSql).toContain("'sale_service'");
    expect(consumptionSql).toContain("insufficient stock");
  });

  it("old 5-arg checkout_order is replaced (lines required for deduct)", () => {
    expect(consumptionSql).toContain(
      "drop function if exists public.checkout_order(uuid, numeric, text, text, text)",
    );
    expect(consumptionSql).toContain("p_lines jsonb default '[]'::jsonb");
  });
});