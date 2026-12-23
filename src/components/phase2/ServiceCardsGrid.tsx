import { useEffect, useMemo, useState } from "react";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { Phase1Loading } from "@/components/phase1/Phase1States";
import { ServiceRecipeEditor } from "@/components/phase2/ServiceRecipeEditor";
import { useCanEditServicePrice } from "@/hooks/useCanEditServicePrice";
import { useCanManageCatalog } from "@/hooks/useCanManageCatalog";
import {
  updateServiceName,
  deactivateService,
  updateServicePrice,
  updateServicePriceMethod,
} from "@/lib/data/phase2/catalogWrites";
import {
  priceMethodSelectValue,
  SERVICE_PRICE_METHOD_PRESETS,
} from "@/lib/catalog/servicePriceMethods";
import { userFacingError } from "@/lib/copy/userFacing";
import { formatPhp } from "@/lib/format/money";

type Consumable = {
  qty_per_unit: number;
  inventory_items: { sku: string; name: string } | null;
};

export type ServiceCardModel = {
  id: string;
  name: string;
  base_price: number;
  price_method: string;
  categoryName: string;
  categoryColor: string;
  consumables: Consumable[];
};

export function ServiceCardsGrid({
  refreshKey = 0,
  onRecipeSaved,
}: {
  refreshKey?: number;
  onRecipeSaved?: () => void;
}) {
  const [rows, setRows] = useState<ServiceCardModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState<ServiceCardModel | null>(null);
  const [priceDraft, setPriceDraft] = useState("");
  const [priceSaving, setPriceSaving] = useState(false);
  const [priceMessage, setPriceMessage] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [nameSaving, setNameSaving] = useState(false);
  const [nameMessage, setNameMessage] = useState<string | null>(null);
  const [methodSelect, setMethodSelect] = useState("flat");
  const [customMethodDraft, setCustomMethodDraft] = useState("");
  const [methodSaving, setMethodSaving] = useState(false);
  const [methodMessage, setMethodMessage] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState<string | null>(null);
  const canEditPrice = useCanEditServicePrice();
  const canManageMaterials = useCanManageCatalog();

  useEffect(() => {
    setLoading(true);
    const supabase = getRelationalSupabase();
    void supabase
      .from("services")
      .select(
        "id, name, base_price, price_method, service_categories(name, color), service_consumables(qty_per_unit, inventory_items(sku, name))",
      )
      .eq("is_active", true)
      .order("name")
      .then(({ data, error: err }) => {
        setLoading(false);
        if (err) {
          setError(err.message);
          return;
        }
        type Raw = {
          id: string;
          name: string;
          base_price: number;
          price_method: string;
          service_categories: { name: string; color: string } | null;
          service_consumables: Consumable[];
        };
        setRows(
          ((data ?? []) as unknown as Raw[]).map((r) => ({
            id: r.id,
            name: r.name,
            base_price: r.base_price,
            price_method: r.price_method,
            categoryName: r.service_categories?.name ?? "Other",
            categoryColor: r.service_categories?.color ?? "#c9a227",
            consumables: r.service_consumables ?? [],
          })),
        );
      });
  }, [refreshKey]);

  const categories = useMemo(() => {
    const set = new Set(rows.map((r) => r.categoryName));
    return ["all", ...Array.from(set).sort()];
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (category !== "all" && r.categoryName !== category) return false;
      if (!q) return true;
      return r.name.toLowerCase().includes(q) || r.categoryName.toLowerCase().includes(q);
    });
  }, [rows, search, category]);

  useEffect(() => {
    if (!selected) return;
    setPriceDraft(String(selected.base_price));
    setPriceMessage(null);
    setNameDraft(selected.name);
    setNameMessage(null);
    const currentMethod = selected.price_method || "flat";
    setMethodSelect(priceMethodSelectValue(currentMethod, SERVICE_PRICE_METHOD_PRESETS));
    setCustomMethodDraft(
      priceMethodSelectValue(currentMethod, SERVICE_PRICE_METHOD_PRESETS) === "__custom__"
        ? currentMethod
        : "",
    );
    setMethodMessage(null);
    setDeleteMessage(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  const patchServicePrice = (serviceId: string, basePrice: number) => {
    setRows((prev) =>
      prev.map((r) => (r.id === serviceId ? { ...r, base_price: basePrice } : r)),
    );
    setSelected((prev) => (prev && prev.id === serviceId ? { ...prev, base_price: basePrice } : prev));
  };

  const patchServiceName = (serviceId: string, name: string) => {
    setRows((prev) => prev.map((r) => (r.id === serviceId ? { ...r, name } : r)));
    setSelected((prev) => (prev && prev.id === serviceId ? { ...prev, name } : prev));
  };

  const patchServicePriceMethod = (serviceId: string, priceMethod: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === serviceId ? { ...r, price_method: priceMethod } : r)),
    );
    setSelected((prev) =>
      prev && prev.id === serviceId ? { ...prev, price_method: priceMethod } : prev,
    );
  };

  const resolvedPriceMethod =
    methodSelect === "__custom__" ? customMethodDraft.trim() : methodSelect.trim();

  if (loading) {
    return <Phase1Loading variant="card" label="Loading services" />;
  }
  if (error) {
    return <p className="text-sm text-rose-700">{error}</p>;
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
            placeholder="Service name…"
            className="mt-1 w-full rounded-xl border border-nehemiah-border px-3 py-2.5"
          />
        </label>
        <label className="text-sm">
          <span className="font-medium text-nehemiah-text">Category</span>
          <select
            className="mt-1 w-full min-w-[10rem] rounded-xl border border-nehemiah-border px-3 py-2.5 sm:w-48"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === "all" ? "All categories" : c}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs text-nehemiah-text-muted sm:pb-2">
          {filtered.length} service{filtered.length === 1 ? "" : "s"} · tap a card to set price and
          materials
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((svc) => {
          const count = svc.consumables.length;
          const ready = count > 0;
          const preview = svc.consumables
            .slice(0, 2)
            .map((c) => c.inventory_items?.name)
            .filter(Boolean)
            .join(", ");
          return (
            <button
              key={svc.id}
              type="button"
              onClick={() => setSelected(svc)}
              className="group flex min-h-[140px] flex-col rounded-2xl border border-nehemiah-border bg-white p-4 text-left shadow-sm transition hover:border-nehemiah-gold/50 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nehemiah-gold"
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className="inline-block h-1.5 w-10 rounded-full"
                  style={{ backgroundColor: svc.categoryColor }}
                  aria-hidden
                />
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    ready ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"
                  }`}
                >
                  {ready ? `${count} linked` : "Set up"}
                </span>
              </div>
              <p className="mt-2 line-clamp-2 text-base font-semibold text-nehemiah-text group-hover:text-nehemiah-navy">
                {svc.name}
              </p>
              <p className="mt-1 text-xs text-nehemiah-text-muted">{svc.categoryName}</p>
              <p className="mt-auto pt-3 text-sm font-medium text-nehemiah-navy">
                {Number(svc.base_price) > 0 ? formatPhp(svc.base_price) : "—"}
                <span className="font-normal text-nehemiah-text-muted"> · {svc.price_method}</span>
              </p>
              {preview ? (
                <p className="mt-1 line-clamp-1 text-[11px] text-nehemiah-text-muted">{preview}</p>
              ) : (
                <p className="mt-1 text-[11px] text-amber-800/80">Tap to add inventory items</p>
              )}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-nehemiah-border p-8 text-center text-sm text-nehemiah-text-muted">
          No services match your search.
        </p>
      ) : null}

      {selected ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-recipe-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-nehemiah-gold/30 bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-nehemiah-border pb-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-nehemiah-text-muted">
                  {selected.categoryName}
                </p>
                <h2 id="service-recipe-title" className="text-lg font-semibold text-nehemiah-text">
                  {selected.name}
                </h2>
                <p className="mt-0.5 text-sm text-nehemiah-text-muted">
                  {Number(selected.base_price) > 0 ? formatPhp(selected.base_price) : "Price at POS"}{" "}
                  · {selected.price_method}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg px-2 py-1 text-sm font-medium text-nehemiah-text-muted hover:bg-slate-100"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-nehemiah-text">Service name</h3>
                <p className="mt-0.5 text-xs text-nehemiah-text-muted">
                  Shown on this catalog and at POS. Requires catalog permission.
                </p>
                {canManageMaterials ? (
                  <div className="mt-2 flex flex-wrap items-end gap-2">
                    <label className="min-w-[12rem] flex-1 text-sm">
                      <span className="sr-only">Service name</span>
                      <input
                        type="text"
                        required
                        className="w-full rounded-lg border border-nehemiah-border px-3 py-2.5 text-sm"
                        value={nameDraft}
                        onChange={(e) => setNameDraft(e.target.value)}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={
                        nameSaving || !nameDraft.trim() || nameDraft.trim() === selected.name
                      }
                      className="rounded-lg border border-nehemiah-border bg-white px-4 py-2.5 text-sm font-semibold text-nehemiah-navy hover:bg-slate-50 disabled:opacity-50"
                      onClick={() => {
                        const next = nameDraft.trim();
                        if (!next || next === selected.name) return;
                        setNameSaving(true);
                        setNameMessage(null);
                        void updateServiceName(selected.id, next).then((r) => {
                          setNameSaving(false);
                          if (r.error) {
                            setNameMessage(userFacingError(r.error));
                            return;
                          }
                          patchServiceName(selected.id, next);
                          setNameMessage("Name saved.");
                          onRecipeSaved?.();
                        });
                      }}
                    >
                      {nameSaving ? "Saving…" : "Save name"}
                    </button>
                  </div>
                ) : (
                  <p className="mt-2 text-sm font-medium text-nehemiah-navy">{selected.name}</p>
                )}
                {nameMessage ? (
                  <p className="mt-2 text-xs text-nehemiah-text-muted" role="status">
                    {nameMessage}
                  </p>
                ) : null}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-nehemiah-text">Pricing unit</h3>
                <p className="mt-0.5 text-xs text-nehemiah-text-muted">
                  Label shown after the amount on cards and POS (e.g. per piece, flat, per job).
                </p>
                {canEditPrice ? (
                  <div className="mt-2 flex flex-wrap items-end gap-2">
                    <label className="min-w-[10rem] flex-1 text-sm">
                      <span className="sr-only">Pricing unit</span>
                      <select
                        className="w-full rounded-lg border border-nehemiah-border px-3 py-2.5 text-sm"
                        value={methodSelect}
                        onChange={(e) => setMethodSelect(e.target.value)}
                      >
                        {SERVICE_PRICE_METHOD_PRESETS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                        <option value="__custom__">Other…</option>
                      </select>
                    </label>
                    {methodSelect === "__custom__" ? (
                      <label className="min-w-[10rem] flex-1 text-sm">
                        <span className="sr-only">Custom pricing unit</span>
                        <input
                          type="text"
                          className="w-full rounded-lg border border-nehemiah-border px-3 py-2.5 text-sm"
                          value={customMethodDraft}
                          onChange={(e) => setCustomMethodDraft(e.target.value)}
                          placeholder="e.g. per color"
                        />
                      </label>
                    ) : null}
                    <button
                      type="button"
                      disabled={
                        methodSaving ||
                        !resolvedPriceMethod ||
                        resolvedPriceMethod === selected.price_method
                      }
                      className="rounded-lg border border-nehemiah-border bg-white px-4 py-2.5 text-sm font-semibold text-nehemiah-navy hover:bg-slate-50 disabled:opacity-50"
                      onClick={() => {
                        if (
                          !resolvedPriceMethod ||
                          resolvedPriceMethod === selected.price_method
                        ) {
                          return;
                        }
                        setMethodSaving(true);
                        setMethodMessage(null);
                        void updateServicePriceMethod(selected.id, resolvedPriceMethod).then(
                          (r) => {
                            setMethodSaving(false);
                            if (r.error) {
                              setMethodMessage(userFacingError(r.error));
                              return;
                            }
                            patchServicePriceMethod(selected.id, resolvedPriceMethod);
                            setMethodMessage("Pricing unit saved.");
                            onRecipeSaved?.();
                          },
                        );
                      }}
                    >
                      {methodSaving ? "Saving…" : "Save unit"}
                    </button>
                  </div>
                ) : (
                  <p className="mt-2 text-sm font-medium text-nehemiah-navy">{selected.price_method}</p>
                )}
                {methodMessage ? (
                  <p className="mt-2 text-xs text-nehemiah-text-muted" role="status">
                    {methodMessage}
                  </p>
                ) : null}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-nehemiah-text">List price</h3>
                <p className="mt-0.5 text-xs text-nehemiah-text-muted">
                  Applies everywhere (POS default). You can still override per sale at checkout.
                </p>
                {canEditPrice ? (
                  <div className="mt-2 flex flex-wrap items-end gap-2">
                    <label className="text-sm">
                      <span className="sr-only">Price in pesos</span>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        className="w-36 rounded-lg border border-nehemiah-border px-3 py-2.5 text-sm"
                        value={priceDraft}
                        onChange={(e) => setPriceDraft(e.target.value)}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={priceSaving || Number(priceDraft) < 0}
                      className="rounded-lg bg-nehemiah-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-nehemiah-charcoal disabled:opacity-50"
                      onClick={() => {
                        const next = Number(priceDraft);
                        if (!Number.isFinite(next) || next < 0) return;
                        setPriceSaving(true);
                        setPriceMessage(null);
                        void updateServicePrice(selected.id, next).then((r) => {
                          setPriceSaving(false);
                          if (r.error) {
                            setPriceMessage(r.error);
                            return;
                          }
                          patchServicePrice(selected.id, next);
                          setPriceMessage("Price saved.");
                          onRecipeSaved?.();
                        });
                      }}
                    >
                      {priceSaving ? "Saving…" : "Save price"}
                    </button>
                  </div>
                ) : (
                  <p className="mt-2 text-sm font-medium text-nehemiah-navy">
                    {Number(selected.base_price) > 0 ? formatPhp(selected.base_price) : "—"}
                  </p>
                )}
                {priceMessage ? (
                  <p className="mt-2 text-xs text-nehemiah-text-muted" role="status">
                    {priceMessage}
                  </p>
                ) : null}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-nehemiah-text">Materials for this service</h3>
                {canManageMaterials ? (
                  <ServiceRecipeEditor
                    key={selected.id}
                    serviceId={selected.id}
                    serviceName={selected.name}
                    compact
                    onSaved={() => {
                      onRecipeSaved?.();
                    }}
                  />
                ) : (
                  <div className="mt-2">
                    <ServiceRecipeEditor
                      key={selected.id}
                      serviceId={selected.id}
                      serviceName={selected.name}
                      compact
                    />
                  </div>
                )}
              </div>

              {canManageMaterials ? (
                <div className="border-t border-nehemiah-border pt-4">
                  <h3 className="text-sm font-semibold text-nehemiah-text">Remove service</h3>
                  <p className="mt-0.5 text-xs text-nehemiah-text-muted">
                    Hides this offering from the catalog and POS. Past orders that used it are kept.
                  </p>
                  <button
                    type="button"
                    disabled={deleteBusy}
                    className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-800 hover:bg-red-100 disabled:opacity-50"
                    onClick={() => {
                      if (
                        !window.confirm(
                          `Remove “${selected.name}” from the catalog? It will no longer appear at POS.`,
                        )
                      ) {
                        return;
                      }
                      setDeleteBusy(true);
                      setDeleteMessage(null);
                      void deactivateService(selected.id).then((r) => {
                        setDeleteBusy(false);
                        if (r.error) {
                          setDeleteMessage(userFacingError(r.error));
                          return;
                        }
                        setRows((prev) => prev.filter((row) => row.id !== selected.id));
                        setSelected(null);
                        onRecipeSaved?.();
                      });
                    }}
                  >
                    {deleteBusy ? "Removing…" : "Delete service"}
                  </button>
                  {deleteMessage ? (
                    <p className="mt-2 text-xs text-red-700" role="alert">
                      {deleteMessage}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}