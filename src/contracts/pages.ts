/**
 * Phase 1 UI contracts + Phase 2 Supabase dependencies (planning).
 * Aligns with DATABASE_ANALYST domain boundaries — not deployed schema beyond identity.
 */

export type PageStage = "UI" | "live";

export type PageContract = {
  id: string;
  route: string;
  stage: PageStage;
  /** Phase 2 tables/RPCs; empty = fixture-only in Phase 1 */
  readDependencies: string[];
  writeDependencies: string[];
  notes: string;
};

export const PAGE_CONTRACTS: PageContract[] = [
  { id: "1.01", route: "/owner/dashboard", stage: "live", readDependencies: ["report aggregates (future)"], writeDependencies: [], notes: "Fixture KPIs; live in Phase 2 dashboards last." },
  { id: "1.02", route: "/owner/branches", stage: "live", readDependencies: ["branches", "branch_memberships"], writeDependencies: [], notes: "Live branch list + staff/admin counts." },
  { id: "1.03", route: "/owner/inventory", stage: "live", readDependencies: ["inventory balances", "stock movements"], writeDependencies: ["transfers RPC"], notes: "Side-by-side compare; fixture." },
  { id: "1.04", route: "/owner/services", stage: "live", readDependencies: ["services", "orders"], writeDependencies: [], notes: "Category analytics fixture." },
  { id: "1.05", route: "/owner/products", stage: "live", readDependencies: ["products", "order_lines"], writeDependencies: [], notes: "Product analytics fixture." },
  { id: "1.06", route: "/owner/finance", stage: "live", readDependencies: ["orders", "expenses", "payments"], writeDependencies: [], notes: "P&L formulas server-side in Phase 2." },
  { id: "1.07", route: "/owner/payroll", stage: "live", readDependencies: ["payroll_runs", "payroll_lines"], writeDependencies: ["payroll_post RPC"], notes: "Single posting approval." },
  { id: "1.08", route: "/owner/reports", stage: "live", readDependencies: ["report views"], writeDependencies: [], notes: "Generate via RPC later." },
  { id: "1.09", route: "/owner/users", stage: "live", readDependencies: ["owner_list_users RPC"], writeDependencies: ["trusted provision RPC"], notes: "Owner directory live; writes Phase 2." },
  { id: "1.10", route: "/owner/activity", stage: "live", readDependencies: ["audit_log"], writeDependencies: [], notes: "Append-only audit." },
  { id: "1.11", route: "/owner/settings", stage: "live", readDependencies: ["profiles", "branches"], writeDependencies: ["settings RPC"], notes: "Company/branch settings." },
  { id: "1.12", route: "/admin/dashboard", stage: "live", readDependencies: ["branch-scoped sales"], writeDependencies: [], notes: "Single branch." },
  {
    id: "1.13",
    route: "/services",
    stage: "live",
    readDependencies: ["services", "service_consumables", "service_categories"],
    writeDependencies: [
      "replace_service_consumables",
      "upsert_catalog_service",
      "update_service_price",
      "update_service_name",
      "update_service_price_method",
      "deactivate_service",
    ],
    notes: "Shared services catalog for owner, admin, and staff.",
  },
  {
    id: "1.14",
    route: "/admin/products",
    stage: "live",
    readDependencies: ["products", "inventory_items"],
    writeDependencies: [
      "link_product_inventory",
      "sync_product_inventory_by_sku",
      "replace_product_consumables",
    ],
    notes: "Branch admin catalog links.",
  },
  { id: "1.15", route: "/admin/inventory", stage: "live", readDependencies: ["inventory", "stock movements"], writeDependencies: ["movements RPC"], notes: "" },
  { id: "1.16", route: "/admin/transfers", stage: "live", readDependencies: ["transfer headers/lines"], writeDependencies: ["transfer RPC"], notes: "" },
  { id: "1.17", route: "/pos", stage: "live", readDependencies: ["catalog", "inventory availability"], writeDependencies: ["checkout RPC"], notes: "No duplicate submit." },
  { id: "1.18", route: "/jobs", stage: "live", readDependencies: ["job_orders", "payments"], writeDependencies: ["create_job_order", "complete_job_order"], notes: "Materials on complete." },
  { id: "1.19", route: "/admin/transactions", stage: "live", readDependencies: ["payments", "orders"], writeDependencies: ["refund RPC"], notes: "" },
  { id: "1.20", route: "/admin/expenses", stage: "live", readDependencies: ["expenses"], writeDependencies: ["expense RPC"], notes: "" },
  { id: "1.21", route: "/admin/cash-closing", stage: "live", readDependencies: ["cash_sessions"], writeDependencies: ["close session RPC"], notes: "" },
  { id: "1.22", route: "/admin/staff", stage: "live", readDependencies: ["profiles", "branch_memberships"], writeDependencies: ["staff RPC"], notes: "" },
  { id: "1.23", route: "/admin/attendance", stage: "live", readDependencies: ["attendance"], writeDependencies: ["attendance RPC"], notes: "" },
  { id: "1.24", route: "/admin/payroll", stage: "live", readDependencies: ["payroll_runs"], writeDependencies: ["payroll_post RPC"], notes: "" },
  { id: "1.25", route: "/admin/reports", stage: "live", readDependencies: ["report views"], writeDependencies: [], notes: "" },
  { id: "1.26", route: "/admin/settings", stage: "live", readDependencies: ["branch settings"], writeDependencies: ["settings RPC"], notes: "" },
  { id: "1.27", route: "/staff/dashboard", stage: "live", readDependencies: ["own shift sales"], writeDependencies: [], notes: "No cost/profit." },
  { id: "1.28", route: "/staff/inventory", stage: "live", readDependencies: ["inventory projection"], writeDependencies: [], notes: "Read-only." },
  {
    id: "1.29",
    route: "/staff/products",
    stage: "live",
    readDependencies: ["products", "services", "service_consumables"],
    writeDependencies: [
      "link_product_inventory",
      "replace_product_consumables",
      "replace_service_consumables",
    ],
    notes: "Staff with catalog permission.",
  },
  { id: "1.30", route: "/staff/attendance", stage: "live", readDependencies: ["own attendance"], writeDependencies: ["time_in_out RPC"], notes: "" },
  { id: "1.31", route: "/staff/settings", stage: "live", readDependencies: ["own profile"], writeDependencies: ["profile update"], notes: "" },
];

export function contractForPageId(pageId: string): PageContract | undefined {
  return PAGE_CONTRACTS.find((p) => p.id === pageId);
}