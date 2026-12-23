import { useCallback, useEffect, useState } from "react";
import { Phase1Loading } from "@/components/phase1/Phase1States";
import { useAuth } from "@/app/context/AuthContext";
import { useBranch } from "@/app/context/BranchContext";
import { useCanManageCatalog } from "@/hooks/useCanManageCatalog";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { inventoryItemVisibleAtBranch } from "@/lib/catalog/inventoryBranchScope";
import {
  deactivateInventoryItem,
  updateInventoryBranchRow,
} from "@/lib/data/phase2/catalogWrites";
import { formatPhp } from "@/lib/format/money";

type StockRow = {
  inventoryItemId: string;
  name: string;
  sku: string;
  qtyOnHand: number;
  unit: string;
  reorderLevel: number;
  basePrice: number;
  status: "ok" | "low" | "critical";
};

function stockStatus(qty: number, reorder: number): StockRow["status"] {
  if (qty <= reorder * 0.5) return "critical";
  if (qty <= reorder) return "low";
  return "ok";
}

export function BranchInventoryTable({ refreshKey = 0 }: { refreshKey?: number }) {
  const { isConfigured } = useAuth();
  const { activeBranchId } = useBranch();
  const canManage = useCanManageCatalog();
  const { session } = useAuth();
  const canWrite = canManage || Boolean(session?.isOwner);

  const [rows, setRows] = useState<StockRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<StockRow | null>(null);
  const [formQty, setFormQty] = useState("");
  const [formUnit, setFormUnit] = useState("");
  const [formReorder, setFormReorder] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!isConfigured || !activeBranchId) {
      setLoading(false);
      setRows([]);
      return;
    }
    setLoading(true);
    const supabase = getRelationalSupabase();
    void supabase
      .from("branch_stock")
      .select(
        "qty_on_hand, inventory_item_id, inventory_items(id, sku, name, unit, reorder_level, base_price, is_active, branch_id)",
      )
      .eq("branch_id", activeBranchId)
      .then(({ data, error: qErr }) => {
        setLoading(false);
        if (qErr) {
          setError(qErr.message);
          return;
        }
        type Raw = {
          qty_on_hand: number;
          inventory_item_id: string;
          inventory_items: {
            id: string;
            sku: string;
            name: string;
            unit: string;
            reorder_level: number;
            base_price: number;
            is_active: boolean;
            branch_id: string | null;
          } | null;
        };
        const next = ((data ?? []) as unknown as Raw[])
          .filter(
            (r) =>
              r.inventory_items?.is_active &&
              inventoryItemVisibleAtBranch(r.inventory_items.branch_id, activeBranchId),
          )
          .map((r) => {
            const item = r.inventory_items!;
            const qty = Number(r.qty_on_hand);
            const reorder = Number(item.reorder_level);
            return {
              inventoryItemId: item.id,
              name: item.name,
              sku: item.sku,
              qtyOnHand: qty,
              unit: item.unit,
              reorderLevel: reorder,
              basePrice: Number(item.base_price),
              status: stockStatus(qty, reorder),
            };
          })
          .sort((a, b) => a.name.localeCompare(b.name));
        setRows(next);
      });
  }, [activeBranchId, isConfigured]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const openEdit = (row: StockRow) => {
    setEditing(row);
    setFormQty(String(row.qtyOnHand));
    setFormUnit(row.unit);
    setFormReorder(String(row.reorderLevel));
    setFormPrice(String(row.basePrice));
    setMessage(null);
  };

  if (!activeBranchId) {
    return (
      <p className="text-sm text-nehemiah-text-muted">
        Select a branch to view and edit on-hand stock.
      </p>
    );
  }

  if (loading) {
    return <Phase1Loading variant="card" label="Loading inventory" />;
  }
  if (error) {
    return <p className="text-sm text-rose-700">{error}</p>;
  }

  const statusClass = (s: StockRow["status"]) =>
    s === "critical"
      ? "bg-rose-100 text-rose-800"
      : s === "low"
        ? "bg-amber-100 text-amber-900"
        : "bg-emerald-50 text-emerald-800";

  return (
    <>
      <div className="overflow-x-auto rounded-2xl border border-nehemiah-border bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="border-b border-nehemiah-border bg-slate-50 text-xs text-nehemiah-text-muted">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Item</th>
              <th className="px-4 py-3 text-left font-semibold">On hand</th>
              <th className="px-4 py-3 text-left font-semibold">Unit</th>
              <th className="px-4 py-3 text-left font-semibold">Low stock at</th>
              <th className="px-4 py-3 text-left font-semibold">POS price</th>
              <th className="px-4 py-3 text-left font-semibold">Alert</th>
              {canWrite ? (
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={canWrite ? 7 : 6} className="px-4 py-10 text-center text-nehemiah-text-muted">
                  No stock rows for this branch yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.inventoryItemId} className="border-t border-slate-100">
                  <td className="px-4 py-3">
                    <p className="font-medium text-nehemiah-text">{row.name}</p>
                    <p className="font-mono text-[11px] text-nehemiah-text-muted">{row.sku}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums">{row.qtyOnHand}</td>
                  <td className="px-4 py-3">{row.unit}</td>
                  <td className="px-4 py-3 tabular-nums">{row.reorderLevel}</td>
                  <td className="px-4 py-3">{formatPhp(row.basePrice)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusClass(row.status)}`}>
                      {row.status === "ok" ? "OK" : row.status === "low" ? "Low" : "Critical"}
                    </span>
                  </td>
                  {canWrite ? (
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        className="text-xs font-semibold text-nehemiah-navy hover:underline"
                        onClick={() => openEdit(row)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="ml-3 text-xs font-semibold text-rose-700 hover:underline"
                        onClick={() => {
                          if (!window.confirm(`Remove "${row.name}" from catalog?`)) return;
                          void deactivateInventoryItem(row.inventoryItemId).then((r) => {
                            if (r.error) setMessage(r.error);
                            else load();
                          });
                        }}
                      >
                        Remove
                      </button>
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {editing && canWrite ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditing(null);
          }}
        >
          <form
            className="w-full max-w-md rounded-2xl border border-nehemiah-gold/30 bg-white p-5 shadow-xl"
            onSubmit={(e) => {
              e.preventDefault();
              if (!activeBranchId) return;
              setSaving(true);
              void updateInventoryBranchRow({
                branchId: activeBranchId,
                inventoryItemId: editing.inventoryItemId,
                qtyOnHand: Number(formQty),
                unit: formUnit,
                reorderLevel: Number(formReorder),
                basePrice: Number(formPrice),
              }).then((r) => {
                setSaving(false);
                if (r.error) {
                  setMessage(r.error);
                  return;
                }
                setEditing(null);
                setMessage("Saved.");
                load();
              });
            }}
          >
            <h3 className="text-lg font-semibold text-nehemiah-text">Edit stock</h3>
            <p className="mt-1 text-sm text-nehemiah-text-muted">{editing.name}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm">
                <span className="font-medium">On hand (qty)</span>
                <input
                  required
                  type="number"
                  min={0}
                  step="any"
                  className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2"
                  value={formQty}
                  onChange={(e) => setFormQty(e.target.value)}
                />
              </label>
              <label className="text-sm">
                <span className="font-medium">Unit</span>
                <input
                  required
                  className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2"
                  value={formUnit}
                  onChange={(e) => setFormUnit(e.target.value)}
                />
              </label>
              <label className="text-sm">
                <span className="font-medium">Low stock alert at</span>
                <input
                  required
                  type="number"
                  min={0}
                  step="any"
                  className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2"
                  value={formReorder}
                  onChange={(e) => setFormReorder(e.target.value)}
                />
              </label>
              <label className="text-sm">
                <span className="font-medium">POS price ₱</span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2"
                  value={formPrice}
                  onChange={(e) => setFormPrice(e.target.value)}
                />
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="rounded-lg px-4 py-2 text-sm font-medium text-nehemiah-text-muted hover:bg-slate-100"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-nehemiah-gold px-4 py-2 text-sm font-semibold text-nehemiah-navy disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {message ? <p className="mt-2 text-xs text-nehemiah-text-muted">{message}</p> : null}
    </>
  );
}