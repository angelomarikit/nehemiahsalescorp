import { useEffect, useState } from "react";
import { Phase1Loading } from "@/components/phase1/Phase1States";
import { useCanManageCatalog } from "@/hooks/useCanManageCatalog";
import {
  fetchProductConsumables,
  replaceProductConsumables,
} from "@/lib/data/phase2/inventoryConsumption";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";

type InvOpt = { id: string; label: string };

type Row = { inventory_item_id: string; qty_per_unit: string };

export function ProductRecipeEditor({
  productId,
  productName,
  onSaved,
  compact,
}: {
  productId: string;
  productName?: string;
  onSaved?: () => void;
  compact?: boolean;
}) {
  const canManage = useCanManageCatalog();
  const [inventory, setInventory] = useState<InvOpt[]>([]);
  const [rows, setRows] = useState<Row[]>([{ inventory_item_id: "", qty_per_unit: "1" }]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getRelationalSupabase();
    void supabase
      .from("inventory_items")
      .select("id, sku, name, unit")
      .eq("is_active", true)
      .order("sku")
      .then(({ data, error }) => {
        if (!error) {
          setInventory(
            (data ?? []).map((r) => ({
              id: r.id,
              label: `${r.sku} · ${r.name} (${r.unit})`,
            })),
          );
        }
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    setMessage(null);
    setLoading(true);
    void fetchProductConsumables(productId)
      .then((list) => {
        if (list.length === 0) {
          setRows([{ inventory_item_id: "", qty_per_unit: "1" }]);
        } else {
          setRows(
            list.map((r) => ({
              inventory_item_id: r.inventory_item_id,
              qty_per_unit: String(r.qty_per_unit),
            })),
          );
        }
        setLoading(false);
      })
      .catch((e: Error) => {
        setMessage(e.message);
        setLoading(false);
      });
  }, [productId]);

  if (loading) {
    return <Phase1Loading variant="inline" label="Loading stock links" />;
  }

  if (!canManage) {
    const filled = rows.filter((r) => r.inventory_item_id);
    return (
      <div className="text-sm">
        {productName ? (
          <p className="font-semibold text-nehemiah-text">{productName}</p>
        ) : null}
        {filled.length === 0 ? (
          <p className="mt-2 text-nehemiah-text-muted">No inventory linked yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {filled.map((row, idx) => {
              const inv = inventory.find((i) => i.id === row.inventory_item_id);
              return (
                <li
                  key={idx}
                  className="flex justify-between gap-2 rounded-lg border border-nehemiah-border bg-slate-50 px-3 py-2"
                >
                  <span>{inv?.label ?? "Item"}</span>
                  <span className="font-medium tabular-nums">× {row.qty_per_unit}</span>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 text-xs text-nehemiah-text-muted">
          Ask your branch admin or enable catalog permission to edit product stock links.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);
        const items = rows
          .filter((r) => r.inventory_item_id && Number(r.qty_per_unit) > 0)
          .map((r) => ({
            inventory_item_id: r.inventory_item_id,
            qty_per_unit: Number(r.qty_per_unit),
          }));
        void replaceProductConsumables(productId, items).then((r) => {
          setSaving(false);
          if (r.error) {
            setMessage(r.error);
            return;
          }
          setMessage("Saved. POS sales will deduct these items.");
          onSaved?.();
        });
      }}
    >
      {!compact ? (
        <p className="text-xs text-nehemiah-text-muted">
          Add every inventory SKU this product uses (e.g. packaging + inserts). Checkout deducts all
          rows.
        </p>
      ) : null}

      <ul className={`space-y-2 ${compact ? "mt-0" : "mt-3"}`}>
        {rows.map((row, idx) => (
          <li key={idx} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              className="min-w-0 flex-1 rounded-lg border border-nehemiah-border bg-white px-3 py-2.5 text-sm"
              value={row.inventory_item_id}
              onChange={(e) => {
                const next = [...rows];
                next[idx] = { ...next[idx], inventory_item_id: e.target.value };
                setRows(next);
              }}
            >
              <option value="">Choose inventory item…</option>
              {inventory.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0.0001}
              step="any"
              className="w-full rounded-lg border border-nehemiah-border px-3 py-2.5 text-sm sm:w-24"
              value={row.qty_per_unit}
              onChange={(e) => {
                const next = [...rows];
                next[idx] = { ...next[idx], qty_per_unit: e.target.value };
                setRows(next);
              }}
              placeholder="Qty"
              aria-label="Quantity per product sold"
            />
            {rows.length > 1 ? (
              <button
                type="button"
                className="text-xs font-medium text-rose-700 hover:underline"
                onClick={() => setRows(rows.filter((_, i) => i !== idx))}
              >
                Remove
              </button>
            ) : null}
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded-lg border border-nehemiah-gold/40 px-3 py-2 text-sm font-medium text-nehemiah-text hover:bg-nehemiah-gold/10"
          onClick={() => setRows([...rows, { inventory_item_id: "", qty_per_unit: "1" }])}
        >
          + Add item
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-nehemiah-gold px-5 py-2 text-sm font-semibold text-nehemiah-navy hover:bg-nehemiah-gold-dim disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save links"}
        </button>
      </div>
      {message ? (
        <p className="mt-3 text-sm text-nehemiah-text-muted" role="status">
          {message}
        </p>
      ) : null}
    </form>
  );
}