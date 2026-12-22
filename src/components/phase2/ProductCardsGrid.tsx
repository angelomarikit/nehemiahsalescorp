import { useEffect, useMemo, useState } from "react";
import { Phase1Loading } from "@/components/phase1/Phase1States";
import { ProductRecipeEditor } from "@/components/phase2/ProductRecipeEditor";
import { useCanManageCatalog } from "@/hooks/useCanManageCatalog";
import {
  fetchInventoryByIds,
  formatProductLinkLabel,
} from "@/lib/data/phase2/catalogInventoryResolve";
import { syncProductInventoryBySku } from "@/lib/data/phase2/inventoryConsumption";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { formatPhp } from "@/lib/format/money";
import { userFacingError } from "@/lib/copy/userFacing";

type ConsumableRow = { inventory_item_id: string; qty_per_unit: number };

export type ProductCardModel = {
  id: string;
  sku: string;
  name: string;
  base_price: number;
  consumables: ConsumableRow[];
  legacyInventoryItemId: string | null;
  linkLabel: string;
};

export function ProductCardsGrid({
  refreshKey = 0,
  onLinksSaved,
}: {
  refreshKey?: number;
  onLinksSaved?: () => void;
}) {
  const [rows, setRows] = useState<ProductCardModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "linked" | "unlinked">("all");
  const [selected, setSelected] = useState<ProductCardModel | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const canManage = useCanManageCatalog();

  const reload = () => {
    setLoading(true);
    setError(null);
    const supabase = getRelationalSupabase();
    void supabase
      .from("products")
      .select("id, sku, name, base_price, inventory_item_id, product_consumables(inventory_item_id, qty_per_unit)")
      .eq("is_active", true)
      .order("sku")
      .then(async ({ data, error: err }) => {
        if (err) {
          setError(err.message);
          setLoading(false);
          return;
        }
        type Raw = {
          id: string;
          sku: string;
          name: string;
          base_price: number;
          inventory_item_id: string | null;
          product_consumables: ConsumableRow[];
        };
        const raw = (data ?? []) as unknown as Raw[];
        const invIds = raw.flatMap((p) => {
          const ids = (p.product_consumables ?? []).map((c) => c.inventory_item_id);
          if (p.inventory_item_id) ids.push(p.inventory_item_id);
          return ids;
        });
        try {
          const invMap = await fetchInventoryByIds(invIds);
          setRows(
            raw.map((p) => {
              const consumables = p.product_consumables ?? [];
              return {
                id: p.id,
                sku: p.sku,
                name: p.name,
                base_price: p.base_price,
                consumables,
                legacyInventoryItemId: p.inventory_item_id,
                linkLabel: formatProductLinkLabel(consumables, p.inventory_item_id, invMap),
              };
            }),
          );
          setLoading(false);
        } catch (e) {
          setError(e instanceof Error ? e.message : "Failed to load inventory names");
          setLoading(false);
        }
      });
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refreshKey triggers reload
  }, [refreshKey]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((p) => {
      const linked =
        p.consumables.length > 0 ||
        Boolean(p.legacyInventoryItemId && !p.linkLabel.includes("not linked"));
      if (filter === "linked" && !linked) return false;
      if (filter === "unlinked" && linked) return false;
      if (!q) return true;
      return (
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.linkLabel.toLowerCase().includes(q)
      );
    });
  }, [rows, search, filter]);

  const unlinkedCount = useMemo(
    () =>
      rows.filter(
        (p) =>
          p.consumables.length === 0 &&
          (p.linkLabel.includes("not linked") || p.linkLabel.includes("broken")),
      ).length,
    [rows],
  );

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  if (loading) {
    return <Phase1Loading variant="card" label="Loading products" />;
  }
  if (error) {
    return <p className="text-sm text-rose-700">{userFacingError(error)}</p>;
  }

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="min-w-[200px] flex-1 text-sm">
          <span className="font-medium text-nehemiah-text">Search</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="SKU or product name…"
            className="mt-1 w-full rounded-xl border border-nehemiah-border px-3 py-2.5"
          />
        </label>
        <label className="text-sm">
          <span className="font-medium text-nehemiah-text">Stock link</span>
          <select
            className="mt-1 w-full min-w-[10rem] rounded-xl border border-nehemiah-border px-3 py-2.5 sm:w-44"
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
          >
            <option value="all">All products</option>
            <option value="linked">Linked to stock</option>
            <option value="unlinked">Needs linking</option>
          </select>
        </label>
        {canManage ? (
          <button
            type="button"
            disabled={syncing}
            className="rounded-xl border border-nehemiah-gold/60 bg-nehemiah-gold/10 px-4 py-2.5 text-sm font-semibold text-nehemiah-navy hover:bg-nehemiah-gold/25 disabled:opacity-50"
            onClick={() => {
              setSyncing(true);
              setSyncMessage(null);
              void syncProductInventoryBySku().then((r) => {
                setSyncing(false);
                if (r.error) {
                  setSyncMessage(userFacingError(r.error));
                  return;
                }
                setSyncMessage(`Matched ${r.updated} product(s) by SKU.`);
                reload();
                onLinksSaved?.();
              });
            }}
          >
            {syncing ? "Matching…" : "Auto-link by SKU"}
          </button>
        ) : null}
        <p className="text-xs text-nehemiah-text-muted sm:pb-2">
          {filtered.length} product{filtered.length === 1 ? "" : "s"}
          {unlinkedCount > 0 ? ` · ${unlinkedCount} need stock link` : ""}
        </p>
      </div>

      {syncMessage ? (
        <p className="mb-3 text-sm text-nehemiah-text-muted" role="status">
          {syncMessage}
        </p>
      ) : null}

      {!canManage ? (
        <p className="mb-4 rounded-xl border border-nehemiah-border bg-slate-50 p-4 text-sm text-nehemiah-text-muted">
          Unlinked products still sell at POS but will not deduct stock. Branch admins and staff
          with <strong>catalog</strong> permission can link inventory here.
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((product) => {
          const linked =
            !product.linkLabel.includes("not linked") &&
            !product.linkLabel.toLowerCase().includes("broken");
          return (
            <button
              key={product.id}
              type="button"
              onClick={() => setSelected(product)}
              className="group flex min-h-[148px] flex-col rounded-2xl border border-nehemiah-border bg-white p-4 text-left shadow-sm transition hover:border-nehemiah-gold/50 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nehemiah-gold"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-nehemiah-gold-dim">
                  {product.sku}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    linked ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"
                  }`}
                >
                  {linked ? "Linked" : "Set up"}
                </span>
              </div>
              <p className="mt-2 line-clamp-2 text-base font-semibold text-nehemiah-text group-hover:text-nehemiah-navy">
                {product.name}
              </p>
              <p className="mt-2 text-lg font-bold text-nehemiah-navy">{formatPhp(product.base_price)}</p>
              <p className="mt-auto pt-3 text-xs leading-snug text-nehemiah-text-muted">
                {product.linkLabel}
              </p>
            </button>
          );
        })}
      </div>

      {selected ? (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-3 sm:items-center"
          role="presentation"
          onClick={() => setSelected(null)}
        >
          <form
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-nehemiah-border bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => e.preventDefault()}
          >
            <p className="font-mono text-xs font-semibold text-nehemiah-gold-dim">{selected.sku}</p>
            <h3 className="mt-1 text-xl font-bold text-nehemiah-text">{selected.name}</h3>
            <p className="mt-1 text-sm text-nehemiah-text-muted">
              List every inventory SKU this product consumes per sale (you can add multiple rows).
            </p>
            <div className="mt-4">
              <ProductRecipeEditor
                key={selected.id}
                productId={selected.id}
                productName={selected.name}
                onSaved={() => {
                  reload();
                  onLinksSaved?.();
                  setSelected(null);
                }}
              />
            </div>
            <button
              type="button"
              className="mt-4 w-full rounded-xl border border-nehemiah-border py-2.5 text-sm font-medium hover:bg-slate-50"
              onClick={() => setSelected(null)}
            >
              Close
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
}