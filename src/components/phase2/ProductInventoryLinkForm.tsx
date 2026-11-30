import { useCanManageCatalog } from "@/hooks/useCanManageCatalog";
import { Phase1Loading } from "@/components/phase1/Phase1States";
import { ProductRecipeEditor } from "@/components/phase2/ProductRecipeEditor";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { syncProductInventoryBySku } from "@/lib/data/phase2/inventoryConsumption";
import { useEffect, useState } from "react";

type ProductOpt = { id: string; sku: string; name: string; linkCount: number };

export function ProductInventoryLinkForm({ onSaved }: { onSaved?: () => void }) {
  const [products, setProducts] = useState<ProductOpt[]>([]);
  const [productId, setProductId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const canManage = useCanManageCatalog();

  const reloadProducts = () => {
    const supabase = getRelationalSupabase();
    void supabase
      .from("products")
      .select("id, sku, name, product_consumables(id)")
      .eq("is_active", true)
      .order("sku")
      .then(({ data }) => {
        type Raw = { id: string; sku: string; name: string; product_consumables: { id: string }[] };
        setProducts(
          ((data ?? []) as unknown as Raw[]).map((p) => ({
            id: p.id,
            sku: p.sku,
            name: p.name,
            linkCount: p.product_consumables?.length ?? 0,
          })),
        );
      });
  };

  useEffect(() => {
    reloadProducts();
    setLoading(false);
  }, []);

  if (loading) {
    return <Phase1Loading variant="inline" label="Loading catalog" />;
  }

  if (!canManage) {
    return (
      <p className="rounded-xl border border-nehemiah-border bg-slate-50 p-4 text-sm text-nehemiah-text-muted">
        Unlinked products can still sell at POS but will not deduct stock. Branch admins and staff
        with <strong>catalog</strong> permission can link multiple inventory items per product here.
      </p>
    );
  }

  const selectedName = products.find((p) => p.id === productId)?.name;
  const unlinked = products.filter((p) => p.linkCount === 0).length;

  return (
    <div className="rounded-xl border border-nehemiah-border bg-white p-4 shadow-sm">
      <h3 className="text-sm font-semibold text-nehemiah-text">Product ↔ inventory</h3>
      <p className="mt-1 text-xs text-nehemiah-text-muted">
        Link one or more stock SKUs per product. Each POS sale deducts every row below.
        {unlinked > 0 ? ` ${unlinked} product(s) not linked yet.` : " All active products have links."}
      </p>

      <label className="mt-3 block text-sm">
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
              {p.linkCount > 0 ? ` ✓ (${p.linkCount} item${p.linkCount === 1 ? "" : "s"})` : " (unlinked)"}
            </option>
          ))}
        </select>
      </label>

      {productId ? (
        <div className="mt-4 border-t border-nehemiah-border pt-4">
          <ProductRecipeEditor
            key={productId}
            productId={productId}
            productName={selectedName}
            onSaved={() => {
              reloadProducts();
              onSaved?.();
            }}
          />
        </div>
      ) : null}

      <div className="mt-4">
        <button
          type="button"
          disabled={syncing}
          className="rounded-lg border border-nehemiah-border px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
          onClick={() => {
            setSyncing(true);
            setMessage(null);
            void syncProductInventoryBySku().then((r) => {
              setSyncing(false);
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
          {syncing ? "Matching…" : "Auto-link by SKU (1 item each)"}
        </button>
      </div>

      {message ? (
        <p className="mt-3 text-sm text-nehemiah-text-muted" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}