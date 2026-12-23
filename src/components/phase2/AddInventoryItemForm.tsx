import { useState } from "react";
import { useBranch } from "@/app/context/BranchContext";
import { createInventoryItem } from "@/lib/data/phase2/catalogWrites";
import { useCanManageCatalog } from "@/hooks/useCanManageCatalog";
import { useAuth } from "@/app/context/AuthContext";

export function AddInventoryItemForm({ onSaved }: { onSaved?: () => void }) {
  const canManage = useCanManageCatalog();
  const { session } = useAuth();
  const { activeBranchId } = useBranch();
  const canWrite = canManage || Boolean(session?.isOwner);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Supplies");
  const [unit, setUnit] = useState("pc");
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
        setSaving(true);
        setMessage(null);
        void createInventoryItem({
          branchId: activeBranchId,
          name,
          category,
          unit,
          reorderLevel: Number(reorderLevel) || 5,
          basePrice: Number(basePrice) || 0,
          isSellable: true,
        }).then((r) => {
          setSaving(false);
          if (r.error) {
            setMessage(r.error);
            return;
          }
          setName("");
          setBasePrice("");
          setMessage(
            "Item added for this branch only — adjust quantity below; POS Stock shows it here.",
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
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <input
          required
          className="rounded-lg border border-nehemiah-border bg-white px-3 py-2 text-sm lg:col-span-2"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Item name"
        />
        <input
          className="rounded-lg border border-nehemiah-border bg-white px-3 py-2 text-sm"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Category"
        />
        <input
          className="rounded-lg border border-nehemiah-border bg-white px-3 py-2 text-sm"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          placeholder="Unit (ream, pc…)"
        />
        <input
          className="rounded-lg border border-nehemiah-border bg-white px-3 py-2 text-sm"
          value={reorderLevel}
          onChange={(e) => setReorderLevel(e.target.value)}
          placeholder="Low stock alert at"
          inputMode="numeric"
        />
        <input
          className="rounded-lg border border-nehemiah-border bg-white px-3 py-2 text-sm"
          value={basePrice}
          onChange={(e) => setBasePrice(e.target.value)}
          placeholder="POS price ₱"
          inputMode="decimal"
        />
      </div>
      {message ? <p className="mt-2 text-xs text-nehemiah-text-muted">{message}</p> : null}
    </form>
  );
}