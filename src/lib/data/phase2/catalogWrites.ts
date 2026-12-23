import { getRelationalSupabase } from "@/lib/supabase/relationalClient";

type RpcClient = {
  rpc: (fn: string, args: Record<string, unknown>) => Promise<{
    data: unknown;
    error: { message: string } | null;
  }>;
};

function rpc() {
  return getRelationalSupabase() as unknown as RpcClient;
}

export async function updateServicePrice(
  serviceId: string,
  basePrice: number,
): Promise<{ error: string | null }> {
  const { error } = await rpc().rpc("update_service_price", {
    p_service_id: serviceId,
    p_base_price: basePrice,
  });
  return { error: error?.message ?? null };
}

export async function updateServiceName(
  serviceId: string,
  name: string,
): Promise<{ error: string | null }> {
  const { error } = await rpc().rpc("update_service_name", {
    p_service_id: serviceId,
    p_name: name,
  });
  return { error: error?.message ?? null };
}

export async function updateServicePriceMethod(
  serviceId: string,
  priceMethod: string,
): Promise<{ error: string | null }> {
  const { error } = await rpc().rpc("update_service_price_method", {
    p_service_id: serviceId,
    p_price_method: priceMethod,
  });
  return { error: error?.message ?? null };
}

export async function deactivateService(serviceId: string): Promise<{ error: string | null }> {
  const { error } = await rpc().rpc("deactivate_service", { p_service_id: serviceId });
  return { error: error?.message ?? null };
}

export async function upsertCatalogProduct(params: {
  branchId: string;
  sku: string;
  name: string;
  categoryName?: string;
  basePrice?: number;
  unit?: string;
  createInventory?: boolean;
  inventoryItemId?: string | null;
}): Promise<{ productId: string | null; error: string | null }> {
  const { data, error } = await rpc().rpc("upsert_catalog_product", {
    p_sku: params.sku.trim(),
    p_name: params.name.trim(),
    p_category_name: params.categoryName ?? "School/Office Supplies",
    p_base_price: params.basePrice ?? 0,
    p_unit: params.unit ?? "pc",
    p_create_inventory: params.createInventory ?? false,
    p_inventory_item_id: params.inventoryItemId ?? null,
    p_branch_id: params.branchId,
  });
  if (error) return { productId: null, error: error.message };
  return { productId: data as string, error: null };
}

export async function upsertCatalogService(params: {
  name: string;
  categoryName?: string;
  priceMethod?: string;
  basePrice?: number;
}): Promise<{ serviceId: string | null; error: string | null }> {
  const { data, error } = await rpc().rpc("upsert_catalog_service", {
    p_name: params.name,
    p_category_name: params.categoryName ?? "Photo & Document",
    p_price_method: params.priceMethod ?? "flat",
    p_base_price: params.basePrice ?? 0,
  });
  if (error) return { serviceId: null, error: error.message };
  return { serviceId: data as string, error: null };
}

export async function createInventoryItem(params: {
  branchId: string;
  sku?: string;
  name: string;
  category?: string;
  unit?: string;
  reorderLevel?: number;
  basePrice?: number;
  isSellable?: boolean;
}): Promise<{ itemId: string | null; error: string | null }> {
  const { data, error } = await rpc().rpc("create_inventory_item", {
    p_branch_id: params.branchId,
    p_sku: params.sku?.trim() || null,
    p_name: params.name,
    p_category: params.category ?? "Supplies",
    p_unit: params.unit ?? "pc",
    p_reorder_level: params.reorderLevel ?? 5,
    p_base_price: params.basePrice ?? 0,
    p_is_sellable: params.isSellable ?? true,
  });
  if (error) return { itemId: null, error: error.message };
  return { itemId: data as string, error: null };
}

export async function updateInventoryBranchRow(params: {
  branchId: string;
  inventoryItemId: string;
  qtyOnHand: number;
  unit: string;
  reorderLevel: number;
  basePrice: number;
}): Promise<{ error: string | null }> {
  const { error } = await rpc().rpc("update_inventory_branch_row", {
    p_branch_id: params.branchId,
    p_inventory_item_id: params.inventoryItemId,
    p_qty_on_hand: params.qtyOnHand,
    p_unit: params.unit,
    p_reorder_level: params.reorderLevel,
    p_base_price: params.basePrice,
  });
  return { error: error?.message ?? null };
}

export async function deactivateInventoryItem(itemId: string): Promise<{ error: string | null }> {
  const { error } = await rpc().rpc("deactivate_inventory_item", { p_item_id: itemId });
  return { error: error?.message ?? null };
}

export type ExpenseCategory = { id: string; name: string; sort_order: number };

export async function fetchExpenseCategories(): Promise<ExpenseCategory[]> {
  const supabase = getRelationalSupabase();
  const { data, error } = await supabase
    .from("expense_categories")
    .select("id, name, sort_order")
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw new Error(error.message);
  return (data ?? []) as ExpenseCategory[];
}