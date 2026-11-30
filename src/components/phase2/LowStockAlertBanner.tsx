import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/app/context/AuthContext";
import { useBranch } from "@/app/context/BranchContext";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";

type AlertRow = { name: string; qty: number; reorder: number; unit: string };

export function LowStockAlertBanner({ inventoryPath = "/admin/inventory" }: { inventoryPath?: string }) {
  const { isConfigured, session } = useAuth();
  const { activeBranchId } = useBranch();
  const [rows, setRows] = useState<AlertRow[]>([]);

  useEffect(() => {
    if (!isConfigured) return;
    const supabase = getRelationalSupabase();
    let query = supabase
      .from("branch_stock")
      .select("qty_on_hand, inventory_items(name, unit, reorder_level, is_active)")
      .limit(200);
    if (activeBranchId) {
      query = query.eq("branch_id", activeBranchId);
    } else if (!session?.isOwner) {
      setRows([]);
      return;
    }
    void query.then(({ data }) => {
      type Raw = {
        qty_on_hand: number;
        inventory_items: { name: string; unit: string; reorder_level: number; is_active: boolean } | null;
      };
      const alerts = ((data ?? []) as unknown as Raw[])
        .filter((r) => r.inventory_items?.is_active)
        .map((r) => ({
          name: r.inventory_items!.name,
          unit: r.inventory_items!.unit,
          qty: Number(r.qty_on_hand),
          reorder: Number(r.inventory_items!.reorder_level),
        }))
        .filter((r) => r.qty <= r.reorder)
        .sort((a, b) => a.qty / a.reorder - b.qty / b.reorder)
        .slice(0, 5)
        .map((r) => ({ name: r.name, qty: r.qty, reorder: r.reorder, unit: r.unit }));
      setRows(alerts);
    });
  }, [activeBranchId, isConfigured, session?.isOwner]);

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-900">
        Stock levels OK — nothing at or below reorder point.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-amber-300 bg-gradient-to-r from-amber-50 to-white px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-amber-950">
            Low stock alert ({rows.length}
            {rows.length >= 5 ? "+" : ""} items)
          </p>
          <ul className="mt-2 space-y-1 text-xs text-amber-900">
            {rows.map((r) => (
              <li key={r.name}>
                <span className="font-medium">{r.name}</span> — {r.qty} {r.unit} (alert at {r.reorder})
              </li>
            ))}
          </ul>
        </div>
        <Link
          to={inventoryPath}
          className="shrink-0 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
        >
          View inventory
        </Link>
      </div>
    </div>
  );
}