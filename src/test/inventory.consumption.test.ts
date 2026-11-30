import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const migrationPath = resolve(
  process.cwd(),
  "supabase/migrations/20251201120000_inventory_consumption.sql",
);

describe("inventory consumption migration", () => {
  const sql = readFileSync(migrationPath, "utf8");

  it("defines BOM and transactional RPCs", () => {
    expect(sql).toContain("service_consumables");
    for (const fn of [
      "apply_stock_delta",
      "consume_for_service",
      "checkout_order",
      "create_job_order",
      "complete_job_order",
      "replace_service_consumables",
    ]) {
      expect(sql).toContain(`public.${fn}`);
    }
  });

  it("links sellable products to inventory", () => {
    expect(sql).toContain("inventory_item_id");
  });
});

describe("catalog manage access migration", () => {
  const sql = readFileSync(
    resolve(process.cwd(), "supabase/migrations/20251201160000_catalog_manage_access.sql"),
    "utf8",
  );

  it("allows branch admins and staff catalog permission", () => {
    expect(sql).toContain("can_manage_catalog");
    expect(sql).not.toContain("owner only");
  });
});

describe("product inventory link migration", () => {
  const sql = readFileSync(
    resolve(process.cwd(), "supabase/migrations/20251201140000_product_inventory_link.sql"),
    "utf8",
  );

  it("exposes link RPCs", () => {
    expect(sql).toContain("link_product_inventory");
    expect(sql).toContain("sync_product_inventory_by_sku");
  });
});