import { useEffect, useState } from "react";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { upsertCatalogService } from "@/lib/data/phase2/catalogWrites";
import { useCanManageCatalog } from "@/hooks/useCanManageCatalog";
import { useAuth } from "@/app/context/AuthContext";

type CatOpt = { id: string; name: string };

export function AddServiceForm({ onSaved }: { onSaved?: () => void }) {
  const canManage = useCanManageCatalog();
  const { session } = useAuth();
  const ownerCanWrite = Boolean(session?.isOwner);
  const canWrite = canManage || ownerCanWrite;

  const [categories, setCategories] = useState<CatOpt[]>([]);
  const [name, setName] = useState("");
  const [categoryName, setCategoryName] = useState("Photo & Document");
  const [priceMethod, setPriceMethod] = useState("flat");
  const [basePrice, setBasePrice] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getRelationalSupabase();
    void supabase
      .from("service_categories")
      .select("id, name")
      .order("sort_order")
      .then(({ data }) => setCategories((data ?? []) as CatOpt[]));
  }, []);

  if (!canWrite) {
    return (
      <p className="text-sm text-nehemiah-text-muted">
        View service requirements below. Ask your branch admin for catalog permission (or sign in as
        owner) to add new services.
      </p>
    );
  }

  return (
    <form
      className="rounded-xl border border-nehemiah-gold/30 bg-white p-4 shadow-sm"
      onSubmit={(e) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);
        void upsertCatalogService({
          name,
          categoryName,
          priceMethod,
          basePrice: Number(basePrice) || 0,
        }).then((r) => {
          setSaving(false);
          if (r.error) {
            setMessage(r.error);
            return;
          }
          setName("");
          setBasePrice("");
          setMessage("Service saved. Set required materials below.");
          onSaved?.();
        });
      }}
    >
      <h3 className="text-sm font-semibold text-nehemiah-text">Add service</h3>
      <p className="mt-1 text-xs text-nehemiah-text-muted">
        New offerings appear in POS after you define required inventory items.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <input
          required
          className="rounded-lg border border-nehemiah-border px-3 py-2 text-sm lg:col-span-2"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Service name"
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
        </select>
        <input
          className="rounded-lg border border-nehemiah-border px-3 py-2 text-sm"
          value={priceMethod}
          onChange={(e) => setPriceMethod(e.target.value)}
          placeholder="Price method (e.g. per piece)"
        />
        <input
          className="rounded-lg border border-nehemiah-border px-3 py-2 text-sm"
          value={basePrice}
          onChange={(e) => setBasePrice(e.target.value)}
          placeholder="Base price ₱"
          inputMode="decimal"
        />
      </div>
      <button
        type="submit"
        disabled={saving || !name.trim()}
        className="mt-3 rounded-lg bg-nehemiah-navy px-4 py-2 text-sm font-semibold text-nehemiah-gold hover:bg-nehemiah-charcoal disabled:opacity-50"
      >
        {saving ? "Saving…" : "Save service"}
      </button>
      {message ? <p className="mt-2 text-xs text-nehemiah-text-muted">{message}</p> : null}
    </form>
  );
}