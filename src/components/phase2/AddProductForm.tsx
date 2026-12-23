import { useEffect, useState } from "react";
import { useBranch } from "@/app/context/BranchContext";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { inventoryItemsBranchOrFilter } from "@/lib/catalog/inventoryBranchScope";
import { upsertCatalogProduct } from "@/lib/data/phase2/catalogWrites";
import { useCanManageCatalog } from "@/hooks/useCanManageCatalog";
import { useAuth } from "@/app/context/AuthContext";
import { userFacingError } from "@/lib/copy/userFacing";

type CatOpt = { id: string; name: string };
type InvOpt = { id: string; label: string };

export function AddProductForm({
  onSaved,
}: {
  onSaved?: (productId: string | null) => void;
}) {
  const canManage = useCanManageCatalog();
  const { session } = useAuth();
  const { activeBranchId } = useBranch();
  const canWrite = canManage || Boolean(session?.isOwner);

  const [categories, setCategories] = useState<CatOpt[]>([]);
  const [inventory, setInventory] = useState<InvOpt[]>([]);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [categoryName, setCategoryName] = useState("School/Office Supplies");
  const [unit, setUnit] = useState("pc");
  const [basePrice, setBasePrice] = useState("");
  const [createInventory, setCreateInventory] = useState(true);
  const [inventoryItemId, setInventoryItemId] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getRelationalSupabase();
    void supabase
      .from("product_categories")
      .select("id, name")
      .order("sort_order")
      .then(({ data }) => {
        const cats = (data ?? []) as CatOpt[];
        setCategories(cats);
        if (cats[0]?.name) setCategoryName(cats[0].name);
      });
    if (!activeBranchId) {
      setInventory([]);
      return;
    }
    void supabase
      .from("inventory_items")
      .select("id, sku, name, unit")
      .eq("is_active", true)
      .or(inventoryItemsBranchOrFilter(activeBranchId))
      .order("sku")
      .then(({ data }) =>
        setInventory(
          (data ?? []).map((r) => ({
            id: r.id,
            label: `${r.sku} · ${r.name} (${r.unit})`,
          })),
        ),
      );
  }, [activeBranchId]);

  if (!canWrite) {
    return (
      <p className="text-sm text-nehemiah-text-muted">
        Ask your branch admin to add new products, or request catalog permission on your staff
        account.
      </p>
    );
  }

  if (!activeBranchId) {
    return (
      <p className="text-sm text-nehemiah-text-muted">
        Select an operational branch before adding products (owner: Owner → Branches).
      </p>
    );
  }

  const linkMode = createInventory ? "new" : inventoryItemId ? "pick" : "sku-only";

  return (
    <form
      className="rounded-xl border border-nehemiah-gold/30 bg-white p-4 shadow-sm"
      onSubmit={(e) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);
        void upsertCatalogProduct({
          branchId: activeBranchId,
          sku,
          name,
          categoryName,
          unit,
          basePrice: Number(basePrice) || 0,
          createInventory: createInventory,
          inventoryItemId: createInventory ? null : inventoryItemId || null,
        }).then((r) => {
          setSaving(false);
          if (r.error) {
            setMessage(userFacingError(r.error));
            return;
          }
          setSku("");
          setName("");
          setBasePrice("");
          setInventoryItemId("");
          if (linkMode === "new") {
            setMessage("Product saved with matching stock SKU created/updated and linked.");
          } else if (linkMode === "pick") {
            setMessage("Product saved and linked to the inventory item you selected.");
          } else {
            setMessage(
              "Product saved. Link stock from the card below, or use Auto-link when SKUs match.",
            );
          }
          onSaved?.(r.productId);
        });
      }}
    >
      <h3 className="text-sm font-semibold text-nehemiah-text">Add product</h3>
      <p className="mt-1 text-xs text-nehemiah-text-muted">
        New items appear on the POS Products tab after you link stock (or enable matching inventory
        below).
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
        <input
          required
          className="rounded-lg border border-nehemiah-border px-3 py-2 text-sm font-mono uppercase lg:col-span-1"
          value={sku}
          onChange={(e) => setSku(e.target.value)}
          placeholder="SKU"
        />
        <input
          required
          className="rounded-lg border border-nehemiah-border px-3 py-2 text-sm lg:col-span-2"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Product name"
        />
        <select
          className="rounded-lg border border-nehemiah-border px-3 py-2 text-sm"
          value={categoryName}
          onChange={(e) => setCategoryName(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
          {categories.length === 0 ? (
            <option value="School/Office Supplies">School/Office Supplies</option>
          ) : null}
        </select>
        <input
          className="rounded-lg border border-nehemiah-border px-3 py-2 text-sm"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          placeholder="Unit (pc, ream…)"
        />
        <input
          type="number"
          min={0}
          step="0.01"
          className="rounded-lg border border-nehemiah-border px-3 py-2 text-sm"
          value={basePrice}
          onChange={(e) => setBasePrice(e.target.value)}
          placeholder="Price ₱"
        />
      </div>

      <fieldset className="mt-4 space-y-2 rounded-lg border border-nehemiah-border bg-slate-50/80 p-3 text-sm">
        <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-nehemiah-text-muted">
          Stock link
        </legend>
        <label className="flex items-start gap-2">
          <input
            type="radio"
            name="stock-link"
            className="mt-1"
            checked={createInventory}
            onChange={() => {
              setCreateInventory(true);
              setInventoryItemId("");
            }}
          />
          <span>
            <span className="font-medium">Create/update inventory with same SKU</span>
            <span className="block text-xs text-nehemiah-text-muted">
              Recommended for new products — POS can deduct stock after you set on-hand qty.
            </span>
          </span>
        </label>
        <label className="flex items-start gap-2">
          <input
            type="radio"
            name="stock-link"
            className="mt-1"
            checked={!createInventory && Boolean(inventoryItemId)}
            onChange={() => {
              setCreateInventory(false);
              if (!inventoryItemId && inventory[0]) setInventoryItemId(inventory[0].id);
            }}
          />
          <span className="min-w-0 flex-1">
            <span className="font-medium">Link to existing inventory</span>
            <select
              className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2 text-sm disabled:opacity-50"
              disabled={createInventory}
              value={inventoryItemId}
              onChange={(e) => {
                setCreateInventory(false);
                setInventoryItemId(e.target.value);
              }}
            >
              <option value="">Select stock SKU…</option>
              {inventory.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.label}
                </option>
              ))}
            </select>
          </span>
        </label>
        <label className="flex items-start gap-2">
          <input
            type="radio"
            name="stock-link"
            className="mt-1"
            checked={!createInventory && !inventoryItemId}
            onChange={() => {
              setCreateInventory(false);
              setInventoryItemId("");
            }}
          />
          <span className="text-nehemiah-text-muted">Link later from the product card</span>
        </label>
      </fieldset>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving || !sku.trim() || !name.trim()}
          className="rounded-lg bg-nehemiah-gold px-4 py-2 text-sm font-semibold text-nehemiah-navy hover:bg-nehemiah-gold-dim disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save product"}
        </button>
        {message ? (
          <p className="text-sm text-nehemiah-text-muted" role="status">
            {message}
          </p>
        ) : null}
      </div>
    </form>
  );
}