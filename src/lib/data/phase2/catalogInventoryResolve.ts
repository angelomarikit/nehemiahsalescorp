import { getRelationalSupabase } from "@/lib/supabase/relationalClient";

export type InventoryRef = { id: string; sku: string; name: string; unit?: string };

export async function fetchInventoryByIds(ids: string[]): Promise<Map<string, InventoryRef>> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return new Map();
  const supabase = getRelationalSupabase();
  const { data, error } = await supabase
    .from("inventory_items")
    .select("id, sku, name, unit")
    .in("id", unique);
  if (error) throw new Error(error.message);
  const map = new Map<string, InventoryRef>();
  for (const row of data ?? []) {
    map.set(row.id, row as InventoryRef);
  }
  return map;
}

export function formatProductLinkLabel(
  consumables: { inventory_item_id: string; qty_per_unit: number }[],
  legacyInventoryItemId: string | null | undefined,
  map: Map<string, InventoryRef>,
): string {
  const lines = consumables.map((c) => {
    const item = map.get(c.inventory_item_id);
    if (!item) return "Link broken — pick stock again";
    return `${item.sku} × ${c.qty_per_unit}`;
  });
  if (lines.length > 0) return lines.join(", ");
  if (legacyInventoryItemId) {
    const legacy = map.get(legacyInventoryItemId);
    if (legacy) return `${legacy.sku} × 1 (legacy)`;
  }
  return "— not linked";
}