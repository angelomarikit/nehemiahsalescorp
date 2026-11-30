import { useCanManageCatalog } from "@/hooks/useCanManageCatalog";
import { Phase1Loading } from "@/components/phase1/Phase1States";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import {
  linkProductInventory,
  syncProductInventoryBySku,
} from "@/lib/data/phase2/inventoryConsumption";
import { useEffect, useState } from "react";

type ProductOpt = { id: string; sku: string; name: string; inventory_item_id: string | null };
type InvOpt = { id: string; label: string };

export function ProductInventoryLinkForm({ onSaved }: { onSaved?: () => void }) {
  const [products, setProducts] = useState<ProductOpt[]>([]);
  const [inventory, setInventory] = useState<InvOpt[]>([]);
  const [productId, setProductId] = useState("");
  const [inventoryId, setInventoryId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const canManage = useCanManageCatalog();

  const reloadProducts = () => {
    const supabase = getRelationalSupabase();
    void supabase
      .from("products")
      .select("id, sku, name, inventory_item_id")
      .eq("is_active", true)
      .order("sku")
      .then(({ data }) => {
        setProducts((data ?? []) as ProductOpt[]);
      });
  };

  useEffect(() => {
    const supabase = getRelationalSupabase();
    void (async () => {
      const inv = await supabase
        .from("inventory_items")
        .select("id, sku, name, unit")
        .eq("is_active", true)
        .order("sku");
      if (!inv.error) {
        setInventory(
          (inv.data ?? []).map((r) => ({
            id: r.id,
            label: `${r.sku} · ${r.name} (${r.unit})`,
          })),
        );
      }
      reloadProducts();
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!productId) {
      setInventoryId("");
      return;
    }
    const p = products.find((x) => x.id === productId);
    if (p?.inventory_item_id) {
      setInventoryId(p.inventory_item_id);
    }
  }, [productId, products]);

  if (loading) {
    return <Phase1Loading variant="inline" label="Loading catalog" />;
  }

  if (!canManage) {
    return (
      <p className="rounded-xl border border-nehemiah-border bg-slate-50 p-4 text-sm text-nehemiah-text-muted">
        Unlinked products can still sell at POS but will not deduct stock. Branch admins and staff
        with <strong>catalog</strong> permission can create links here.
      </p>
    );
  }

  const unlinked = products.filter((p) => !p.inventory_item_id).length;

  return (
    <div className="rounded-xl border border-nehemiah-border bg-white p-4 shadow-sm">
      <h3 className="text-sm font-semibold text-nehemiah-text">Product ↔ inventory</h3>
      <p className="mt-1 text-xs text-nehemiah-text-muted">
        POS deducts stock when a product is linked to an inventory item.
        {unlinked > 0 ? ` ${unlinked} product(s) not linked yet.` : " All active products are linked."}
      </p>

      <form
        className="mt-3 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!productId || !inventoryId) return;
          setSaving(true);
          setMessage(null);
          void linkProductInventory(productId, inventoryId).then((r) => {
            setSaving(false);
            if (r.error) {
              setMessage(r.error);
              return;
            }
            setMessage("Link saved. Sales will deduct this inventory row.");
            reloadProducts();
            onSaved?.();
          });
        }}
      >
        <label className="block text-sm">
          <span className="font-medium">Product</span>
          <select
            className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2"
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
          >
            <option value="">Select product…</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} · {p.name}
                {p.inventory_item_id ? " ✓" : " (unlinked)"}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="font-medium">Inventory item</span>
          <select
            className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2"
            value={inventoryId}
            onChange={(e) => setInventoryId(e.target.value)}
          >
            <option value="">Select stock SKU…</option>
            {inventory.map((i) => (
              <option key={i.id} value={i.id}>
                {i.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={saving || !productId || !inventoryId}
            className="rounded-lg bg-nehemiah-blue px-4 py-2 text-sm font-semibold text-white hover:bg-nehemiah-blue-hover disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save link"}
          </button>
          <button
            type="button"
            className="rounded-lg border border-nehemiah-border px-4 py-2 text-sm font-medium hover:bg-slate-50"
            onClick={() => {
              setSaving(true);
              setMessage(null);
              void syncProductInventoryBySku().then((r) => {
                setSaving(false);
                if (r.error) {
                  setMessage(r.error);
                  return;
                }
                setMessage(`Matched ${r.updated} product(s) by SKU.`);
                reloadProducts();
                onSaved?.();
              });
            }}
          >
            Auto-link by SKU
          </button>
        </div>
      </form>

      {message ? (
        <p className="mt-3 text-sm text-nehemiah-text-muted" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}