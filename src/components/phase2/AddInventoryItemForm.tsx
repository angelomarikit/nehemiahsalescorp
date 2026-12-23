import { useState } from "react";
import { useBranch } from "@/app/context/BranchContext";
import { createInventoryItem, updateInventoryBranchRow } from "@/lib/data/phase2/catalogWrites";
import { useCanManageCatalog } from "@/hooks/useCanManageCatalog";
import { useAuth } from "@/app/context/AuthContext";
import { userFacingError } from "@/lib/copy/userFacing";

export function AddInventoryItemForm({ onSaved }: { onSaved?: () => void }) {
  const canManage = useCanManageCatalog();
  const { session } = useAuth();
  const { activeBranchId } = useBranch();
  const canWrite = canManage || Boolean(session?.isOwner);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Supplies");
  const [unit, setUnit] = useState("pc");
  const [qtyOnHand, setQtyOnHand] = useState("");
  const [reorderLevel, setReorderLevel] = useState("5");
  const [basePrice, setBasePrice] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!canWrite) {
    return null;
  }

  if (!activeBranchId) {
    return (
      <p className="mb-4 text-sm text-nehemiah-text-muted">
        Select an operational branch (owner: pick a branch on Owner → Branches) before adding stock
        SKUs.
      </p>
    );
  }

  return (
    <form
      className="mb-4 rounded-xl border border-nehemiah-gold/30 bg-slate-50 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const parsedQty = qtyOnHand.trim() === "" ? 0 : Number(qtyOnHand);
        const parsedReorder = Number(reorderLevel) || 5;
        const parsedPrice = Number(basePrice) || 0;
        if (!Number.isFinite(parsedQty) || parsedQty < 0) {
          setMessage("On-hand quantity must be zero or a positive number.");
          return;
        }
        setSaving(true);
        setMessage(null);
        void createInventoryItem({
          branchId: activeBranchId,
          name,
          category,
          unit,
          reorderLevel: parsedReorder,
          basePrice: parsedPrice,
          isSellable: true,
        }).then(async (r) => {
          if (r.error || !r.itemId) {
            setSaving(false);
            setMessage(r.error ? userFacingError(r.error) : "Could not create item.");
            return;
          }
          if (parsedQty > 0) {
            const upd = await updateInventoryBranchRow({
              branchId: activeBranchId,
              inventoryItemId: r.itemId,
              qtyOnHand: parsedQty,
              unit,
              reorderLevel: parsedReorder,
              basePrice: parsedPrice,
            });
            setSaving(false);
            if (upd.error) {
              setMessage(userFacingError(upd.error));
              return;
            }
          } else {
            setSaving(false);
          }
          setName("");
          setQtyOnHand("");
          setBasePrice("");
          setMessage(
            parsedQty > 0
              ? `Item added with ${parsedQty} on hand for this branch. Low-stock alerts use the reorder level below the table.`
              : "Item added at 0 on hand — set quantity in the inventory table or enter on-hand above next time.",
          );
          onSaved?.();
        });
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-nehemiah-text">Add inventory item</h3>
        <button
          type="submit"
          disabled={saving || !name.trim()}
          className="rounded-lg bg-nehemiah-gold px-4 py-2 text-sm font-semibold text-nehemiah-navy hover:bg-nehemiah-gold-dim disabled:opacity-50"
        >
          {saving ? "Saving…" : "Add item"}
        </button>
      </div>
      <p className="mt-1 text-xs text-nehemiah-text-muted">
        SKU is generated automatically. New items belong to this branch only (not shared hubs).
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block text-sm sm:col-span-2 lg:col-span-1">
          <span className="font-medium text-nehemiah-text">Item name</span>
          <input
            required
            className="mt-1 w-full rounded-lg border border-nehemiah-border bg-white px-3 py-2 text-sm"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          <span className="font-medium text-nehemiah-text">Category</span>
          <input
            className="mt-1 w-full rounded-lg border border-nehemiah-border bg-white px-3 py-2 text-sm"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          <span className="font-medium text-nehemiah-text">Unit</span>
          <input
            className="mt-1 w-full rounded-lg border border-nehemiah-border bg-white px-3 py-2 text-sm"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="pc, ream…"
          />
        </label>
        <label className="block text-sm">
          <span className="font-medium text-nehemiah-text">On hand (this branch)</span>
          <input
            type="number"
            min={0}
            step="any"
            className="mt-1 w-full rounded-lg border border-nehemiah-border bg-white px-3 py-2 text-sm"
            value={qtyOnHand}
            onChange={(e) => setQtyOnHand(e.target.value)}
            placeholder="0"
            inputMode="decimal"
            aria-describedby="add-inv-qty-hint"
          />
          <span id="add-inv-qty-hint" className="mt-0.5 block text-[11px] text-nehemiah-text-muted">
            Physical count at this branch. POS and reports use this quantity.
          </span>
        </label>
        <label className="block text-sm">
          <span className="font-medium text-nehemiah-text">Low stock alert at</span>
          <input
            type="number"
            min={0}
            step="any"
            className="mt-1 w-full rounded-lg border border-nehemiah-border bg-white px-3 py-2 text-sm"
            value={reorderLevel}
            onChange={(e) => setReorderLevel(e.target.value)}
            inputMode="decimal"
            aria-describedby="add-inv-reorder-hint"
          />
          <span id="add-inv-reorder-hint" className="mt-0.5 block text-[11px] text-nehemiah-text-muted">
            Dashboard warning when on hand drops to this level — not current stock.
          </span>
        </label>
        <label className="block text-sm">
          <span className="font-medium text-nehemiah-text">POS price (₱)</span>
          <input
            type="number"
            min={0}
            step="0.01"
            className="mt-1 w-full rounded-lg border border-nehemiah-border bg-white px-3 py-2 text-sm"
            value={basePrice}
            onChange={(e) => setBasePrice(e.target.value)}
            placeholder="0"
            inputMode="decimal"
          />
        </label>
      </div>
      {message ? (
        <p className="mt-2 text-xs text-nehemiah-text-muted" role="status">
          {message}
        </p>
      ) : null}
    </form>
  );
}