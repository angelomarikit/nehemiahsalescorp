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

describe("product consumables migration", () => {
  const sql = readFileSync(
    resolve(process.cwd(), "supabase/migrations/20251201210000_product_consumables_service_price.sql"),
    "utf8",
  );

  it("defines multi-SKU products and service price rpc", () => {
    expect(sql).toContain("product_consumables");
    expect(sql).toContain("replace_product_consumables");

    const productUpsert = readFileSync(
      resolve(process.cwd(), "supabase/migrations/20251222120000_upsert_catalog_product.sql"),
      "utf8",
    );
    expect(productUpsert).toContain("upsert_catalog_product");
    expect(productUpsert).toContain("can_write_catalog");
    expect(sql).toContain("consume_for_product");
    expect(sql).toContain("update_service_price");

    const renameSql = readFileSync(
      resolve(process.cwd(), "supabase/migrations/20251223150000_update_service_name.sql"),
      "utf8",
    );
    expect(renameSql).toContain("update_service_name");
    expect(renameSql).toContain("can_write_catalog");

    const methodSql = readFileSync(
      resolve(process.cwd(), "supabase/migrations/20251223160000_update_service_price_method.sql"),
      "utf8",
    );
    expect(methodSql).toContain("update_service_price_method");
    expect(methodSql).toContain("can_edit_service_price");

    const deactivateSql = readFileSync(
      resolve(process.cwd(), "supabase/migrations/20251223170000_deactivate_service.sql"),
      "utf8",
    );
    expect(deactivateSql).toContain("deactivate_service");
    expect(deactivateSql).toContain("can_write_catalog");

    const branchOwned = readFileSync(
      resolve(process.cwd(), "supabase/migrations/20251224100000_branch_owned_inventory.sql"),
      "utf8",
    );
    expect(branchOwned).toContain("branch_id");
    expect(branchOwned).toContain("p_branch_id");
    expect(branchOwned).not.toContain("from public.branches b");
    expect(branchOwned).toContain("values (p_branch_id, item_id, 0)");
  });
});