import { fetchInventoryByIds } from "@/lib/data/phase2/catalogInventoryResolve";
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

export type CheckoutLine = {
  line_type: "product" | "service" | "inventory";
  product_id?: string;
  service_id?: string;
  inventory_item_id?: string;
  description: string;
  quantity: number;
  unit_price: number;
};

export async function createJobOrder(params: {
  branchId: string;
  serviceId: string;
  customerName?: string;
  serviceQty?: number;
  dueDate?: string;
}): Promise<{ jobId: string | null; error: string | null }> {
  const { data, error } = await rpc().rpc("create_job_order", {
    p_branch_id: params.branchId,
    p_service_id: params.serviceId,
    p_customer_name: params.customerName ?? null,
    p_service_qty: params.serviceQty ?? 1,
    p_due_date: params.dueDate ?? null,
  });
  if (error) return { jobId: null, error: error.message };
  return { jobId: data as string, error: null };
}

export async function completeJobOrder(jobId: string): Promise<{ error: string | null }> {
  const { error } = await rpc().rpc("complete_job_order", { p_job_id: jobId });
  return { error: error?.message ?? null };
}

export async function replaceServiceConsumables(
  serviceId: string,
  items: { inventory_item_id: string; qty_per_unit: number }[],
): Promise<{ error: string | null }> {
  const { error } = await rpc().rpc("replace_service_consumables", {
    p_service_id: serviceId,
    p_items: items,
  });
  return { error: error?.message ?? null };
}

export type ServiceConsumableRow = {
  id: string;
  inventory_item_id: string;
  qty_per_unit: number;
  inventory_items: { sku: string; name: string; unit: string } | null;
};

export async function linkProductInventory(
  productId: string,
  inventoryItemId: string,
): Promise<{ error: string | null }> {
  const { error } = await rpc().rpc("link_product_inventory", {
    p_product_id: productId,
    p_inventory_item_id: inventoryItemId,
  });
  return { error: error?.message ?? null };
}

export async function syncProductInventoryBySku(): Promise<{
  updated: number;
  error: string | null;
}> {
  const { data, error } = await rpc().rpc("sync_product_inventory_by_sku", {});
  if (error) return { updated: 0, error: error.message };
  return { updated: Number(data ?? 0), error: null };
}

export async function fetchServiceConsumables(serviceId: string) {
  const supabase = getRelationalSupabase();
  const { data, error } = await supabase
    .from("service_consumables")
    .select("id, inventory_item_id, qty_per_unit, inventory_items(sku, name, unit)")
    .eq("service_id", serviceId)
    .order("inventory_item_id");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as ServiceConsumableRow[];
}

export type ProductConsumableRow = {
  id: string;
  inventory_item_id: string;
  qty_per_unit: number;
  inventory_items: { sku: string; name: string; unit: string } | null;
};

export async function replaceProductConsumables(
  productId: string,
  items: { inventory_item_id: string; qty_per_unit: number }[],
): Promise<{ error: string | null }> {
  const { error } = await rpc().rpc("replace_product_consumables", {
    p_product_id: productId,
    p_items: items,
  });
  return { error: error?.message ?? null };
}

export async function fetchProductConsumables(productId: string) {
  const supabase = getRelationalSupabase();
  const { data, error } = await supabase
    .from("product_consumables")
    .select("id, inventory_item_id, qty_per_unit")
    .eq("product_id", productId)
    .order("inventory_item_id");
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as { id: string; inventory_item_id: string; qty_per_unit: number }[];
  const invMap = await fetchInventoryByIds(rows.map((r) => r.inventory_item_id));
  return rows.map((r) => ({
    ...r,
    inventory_items: invMap.get(r.inventory_item_id) ?? null,
  })) as ProductConsumableRow[];
}