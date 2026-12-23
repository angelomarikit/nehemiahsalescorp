import { Link } from "react-router-dom";
import { Phase1PageLayout } from "@/components/phase1/Phase1PageLayout";
import { Phase1Error, Phase1Loading } from "@/components/phase1/Phase1States";
import { useAuth } from "@/app/context/AuthContext";
import { useBranch } from "@/app/context/BranchContext";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { checkoutOrder } from "@/lib/data/phase2/goLiveWrites";
import { inventoryItemsBranchOrFilter } from "@/lib/catalog/inventoryBranchScope";
import { useCanManageCatalog } from "@/hooks/useCanManageCatalog";
import { usePosCatalogMode } from "@/hooks/usePosCatalogMode";
import { useEffect, useMemo, useState } from "react";
import { formatPhp } from "@/lib/format/money";

type CatalogKind = "service" | "product" | "inventory";

type CatalogLine = {
  id: string;
  name: string;
  price: number;
  stockOnHand?: number | null;
  inventoryLinked?: boolean;
  hasRecipe?: boolean;
  catalogKind: CatalogKind;
};
type CartLine = CatalogLine & {
  qty: number;
  lineType: "product" | "service" | "inventory";
  /** Catalog price when the line was added (for override hint). */
  listPrice: number;
};

const PAYMENT_CHANNELS = [
  { id: "cash", label: "Cash" },
  { id: "gcash", label: "GCash" },
  { id: "card", label: "Card" },
] as const;

type PosTab = "services" | "products" | "stock";

export function PosPage() {
  const { isConfigured, session } = useAuth();
  const { activeBranchId, activeBranchLabel } = useBranch();
  const posCatalogMode = usePosCatalogMode();
  const canManageCatalog = useCanManageCatalog();
  const [tab, setTab] = useState<PosTab>("services");
  const [search, setSearch] = useState("");
  const [channel, setChannel] = useState<(typeof PAYMENT_CHANNELS)[number]["id"]>("cash");
  const [services, setServices] = useState<CatalogLine[]>([]);
  const [products, setProducts] = useState<CatalogLine[]>([]);
  const [stockItems, setStockItems] = useState<CatalogLine[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [checkoutMsg, setCheckoutMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(
    null,
  );
  const [checkingOut, setCheckingOut] = useState(false);

  const catalogTabs = useMemo((): { id: PosTab; label: string }[] => {
    if (posCatalogMode === "services_only") {
      return [{ id: "services", label: "Services" }];
    }
    if (posCatalogMode === "supplies_retail") {
      return [
        { id: "products", label: "Products" },
        { id: "stock", label: "Stock" },
      ];
    }
    return [
      { id: "services", label: "Services" },
      { id: "products", label: "Products" },
      { id: "stock", label: "Stock" },
    ];
  }, [posCatalogMode]);

  const allowedCatalogKinds = useMemo((): CatalogKind[] => {
    if (posCatalogMode === "services_only") return ["service"];
    if (posCatalogMode === "supplies_retail") return ["product", "inventory"];
    return ["service", "product", "inventory"];
  }, [posCatalogMode]);

  useEffect(() => {
    if (posCatalogMode === "services_only") {
      setTab("services");
    } else if (posCatalogMode === "supplies_retail") {
      setTab((current) => (current === "services" ? "products" : current));
    }
  }, [posCatalogMode]);

  const posSubtitle =
    posCatalogMode === "services_only"
      ? "Production branch — services only · materials deduct on checkout"
      : posCatalogMode === "supplies_retail"
        ? "Supplies branch — products and stock only"
        : "Tap items to add · edit unit price in cart · stock deducts on complete";

  const searchPlaceholder =
    posCatalogMode === "services_only"
      ? "Search services…"
      : posCatalogMode === "supplies_retail"
        ? "Search products and stock…"
        : "Search services, products, stock…";

  useEffect(() => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const supabase = getRelationalSupabase();
    const loadServices = posCatalogMode !== "supplies_retail";
    const loadProductsStock = posCatalogMode !== "services_only";

    void (async () => {
      const [svc, prod, stock, recipes] = await Promise.all([
        loadServices
          ? supabase.from("services").select("id, name, base_price").eq("is_active", true)
          : Promise.resolve({ data: [], error: null }),
        loadProductsStock
          ? supabase
              .from("products")
              .select("id, name, base_price, inventory_item_id")
              .eq("is_active", true)
          : Promise.resolve({ data: [], error: null }),
        loadProductsStock
          ? activeBranchId
            ? supabase
                .from("inventory_items")
                .select("id, name, base_price, sku, branch_id")
                .eq("is_active", true)
                .or(inventoryItemsBranchOrFilter(activeBranchId))
            : Promise.resolve({ data: [], error: null })
          : Promise.resolve({ data: [], error: null }),
        loadServices
          ? supabase.from("service_consumables").select("service_id")
          : Promise.resolve({ data: [], error: null }),
      ]);
      if (svc.error || prod.error || stock.error) {
        setError(
          svc.error?.message ?? prod.error?.message ?? stock.error?.message ?? "Catalog load failed",
        );
        setLoading(false);
        return;
      }
      const recipeSet = new Set((recipes.data ?? []).map((r) => r.service_id));

      let stockByInv = new Map<string, number>();
      if (activeBranchId) {
        const { data: stock } = await supabase
          .from("branch_stock")
          .select("inventory_item_id, qty_on_hand")
          .eq("branch_id", activeBranchId);
        stockByInv = new Map(
          (stock ?? []).map((r) => [r.inventory_item_id as string, Number(r.qty_on_hand)]),
        );
      }

      setServices(
        (svc.data ?? []).map((r) => ({
          id: r.id,
          name: r.name,
          price: Number(r.base_price),
          hasRecipe: recipeSet.has(r.id),
          catalogKind: "service" as const,
        })),
      );
      setProducts(
        (prod.data ?? []).map((r) => {
          const invId = r.inventory_item_id as string | null;
          return {
            id: r.id,
            name: r.name,
            price: Number(r.base_price),
            inventoryLinked: Boolean(invId),
            stockOnHand: invId && stockByInv.has(invId) ? stockByInv.get(invId)! : invId ? 0 : null,
            catalogKind: "product" as const,
          };
        }),
      );
      setStockItems(
        (stock.data ?? []).map((r) => {
          const invId = r.id as string;
          return {
            id: invId,
            name: `${r.name} (${r.sku})`,
            price: Number(r.base_price),
            inventoryLinked: true,
            stockOnHand: stockByInv.has(invId) ? stockByInv.get(invId)! : 0,
            catalogKind: "inventory" as const,
          };
        }),
      );
      setLoading(false);
    })();
  }, [isConfigured, activeBranchId, posCatalogMode]);

  const allCatalog = useMemo(
    () => [...services, ...products, ...stockItems],
    [services, products, stockItems],
  );

  const searchActive = search.trim().length > 0;

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    const inScope = (item: CatalogLine) => allowedCatalogKinds.includes(item.catalogKind);
    if (!q) {
      const list =
        tab === "services" ? services : tab === "products" ? products : stockItems;
      return list.filter(inScope);
    }
    return allCatalog.filter((item) => inScope(item) && item.name.toLowerCase().includes(q));
  }, [allCatalog, allowedCatalogKinds, products, search, services, stockItems, tab]);

  const catalogKindToLineType = (kind: CatalogKind): CartLine["lineType"] => kind;

  const cartCount = useMemo(() => cart.reduce((s, line) => s + line.qty, 0), [cart]);
  const total = useMemo(() => cart.reduce((s, i) => s + i.price * i.qty, 0), [cart]);

  const addToCart = (item: CatalogLine) => {
    setCheckoutMsg(null);
    const lineType = catalogKindToLineType(item.catalogKind);
    setCart((prev) => {
      const idx = prev.findIndex((l) => l.id === item.id && l.lineType === lineType);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { ...item, qty: 1, lineType, listPrice: item.price }];
    });
  };

  const adjustQty = (lineType: CartLine["lineType"], id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((l) =>
          l.id === id && l.lineType === lineType ? { ...l, qty: l.qty + delta } : l,
        )
        .filter((l) => l.qty > 0),
    );
  };

  const setLinePrice = (lineType: CartLine["lineType"], id: string, raw: string) => {
    const parsed = Number(raw);
    const nextPrice = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    setCheckoutMsg(null);
    setCart((prev) =>
      prev.map((l) => (l.id === id && l.lineType === lineType ? { ...l, price: nextPrice } : l)),
    );
  };

  const clearCart = () => {
    setCart([]);
    setCheckoutMsg(null);
  };

  const branchReady = Boolean(activeBranchId);

  return (
    <Phase1PageLayout
      pageId="1.17"
      showHeader={false}
      rootClassName="min-h-full bg-nehemiah-workspace p-3 sm:p-6"
    >
      <header className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-nehemiah-gold">
            Point of sale
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-nehemiah-text sm:text-3xl">
            New sale
          </h1>
          <p className="mt-1 text-sm text-nehemiah-text-muted">{posSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {branchReady && activeBranchLabel ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-nehemiah-gold/40 bg-nehemiah-gold/10 px-3 py-1.5 text-sm font-medium text-nehemiah-navy">
              <span className="h-2 w-2 rounded-full bg-nehemiah-gold" aria-hidden />
              {activeBranchLabel.replace(/^Acting as · /, "")}
            </span>
          ) : (
            <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm text-amber-950">
              No branch selected
            </span>
          )}
          <span className="rounded-full bg-white px-3 py-1.5 text-sm font-medium text-nehemiah-text shadow-sm ring-1 ring-nehemiah-border">
            {cartCount} {cartCount === 1 ? "item" : "items"}
          </span>
        </div>
      </header>

      {!branchReady && session?.isOwner ? (
        <div className="mb-4 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/90 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
          <p>Choose an operational branch before you can check out.</p>
          <Link
            to="/owner/branches"
            className="inline-flex justify-center rounded-lg bg-amber-900 px-4 py-2 text-center font-semibold text-white hover:bg-amber-950"
          >
            Select branch
          </Link>
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-nehemiah-border">
          <Phase1Loading variant="card" label="Loading catalog" sublabel={posSubtitle} />
        </div>
      ) : null}
      {error ? <Phase1Error message={error} /> : null}

      {!loading && !error ? (
        <div className="grid gap-5 lg:grid-cols-[1fr_340px] xl:grid-cols-[1fr_380px]">
          <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-nehemiah-border sm:p-5">
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div
                className="inline-flex rounded-xl bg-slate-100 p-1"
                role="tablist"
                aria-label="Catalog type"
              >
                {catalogTabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={`min-w-[5.5rem] rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                      tab === t.id
                        ? "bg-white text-nehemiah-blue shadow-sm"
                        : "text-nehemiah-text-muted hover:text-nehemiah-text"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <label className="relative w-full sm:max-w-xs">
                <span className="sr-only">Search catalog</span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-xl border border-nehemiah-border bg-slate-50 py-2.5 pr-3 pl-10 text-sm outline-none ring-nehemiah-blue transition-shadow focus:bg-white focus:ring-2"
                />
                <span
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-nehemiah-text-muted"
                  aria-hidden
                >
                  ⌕
                </span>
              </label>
            </div>

            {posCatalogMode === "supplies_retail" && tab === "products" && canManageCatalog ? (
              <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-nehemiah-text-muted">
                <Link
                  to="/admin/products"
                  className="inline-flex rounded-lg border border-nehemiah-gold/60 bg-nehemiah-navy px-3 py-1.5 text-xs font-semibold text-nehemiah-gold hover:bg-nehemiah-charcoal"
                >
                  + New product
                </Link>
                <span>
                  Sellable catalog lines live here after you add them on Product catalog. Use the
                  Stock tab for raw SKUs only.
                </span>
              </p>
            ) : null}

            {searchActive ? (
              <p className="mt-3 text-xs font-medium text-nehemiah-gold-dim">
                Showing {filteredCatalog.length} match{filteredCatalog.length === 1 ? "" : "es"}
              </p>
            ) : null}

            {filteredCatalog.length === 0 ? (
              <p className="py-16 text-center text-sm text-nehemiah-text-muted">
                {searchActive
                  ? "No matches — try another search."
                  : "No active items in this catalog yet."}
              </p>
            ) : (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {filteredCatalog.map((item) => (
                  <li key={`${item.catalogKind}-${item.id}`}>
                    <button
                      type="button"
                      onClick={() => addToCart(item)}
                      className="group flex h-full w-full flex-col rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-left transition-all hover:border-nehemiah-blue/30 hover:bg-white hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-nehemiah-blue"
                    >
                      <div className="flex flex-wrap items-start gap-2">
                        <span className="line-clamp-2 flex-1 text-sm font-semibold text-nehemiah-text group-hover:text-nehemiah-blue">
                          {item.name}
                        </span>
                        {(searchActive || tab !== "services") && item.catalogKind === "service" ? (
                          <span className="shrink-0 rounded-md bg-nehemiah-navy/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-nehemiah-navy">
                            Service
                          </span>
                        ) : null}
                        {(searchActive || tab !== "products") && item.catalogKind === "product" ? (
                          <span className="shrink-0 rounded-md bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-700">
                            Product
                          </span>
                        ) : null}
                        {(searchActive || tab !== "stock") && item.catalogKind === "inventory" ? (
                          <span className="shrink-0 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                            Stock
                          </span>
                        ) : null}
                      </div>
                      {item.catalogKind === "service" ? (
                        <p className="mt-2 text-xs text-nehemiah-text-muted">
                          {item.hasRecipe ? "Materials on checkout" : "No recipe — set up in Services"}
                        </p>
                      ) : (
                        <p className="mt-2 text-xs text-nehemiah-text-muted">
                          {item.inventoryLinked
                            ? `On hand: ${item.stockOnHand ?? 0}`
                            : "Not linked to inventory"}
                        </p>
                      )}
                      <span className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-base font-bold text-nehemiah-text">
                          {formatPhp(item.price)}
                        </span>
                        <span className="rounded-lg bg-nehemiah-blue px-2.5 py-1 text-xs font-semibold text-white">
                          Add
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <aside className="lg:sticky lg:top-4 lg:self-start">
            <div className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-nehemiah-border">
              <div className="border-b border-nehemiah-gold/25 bg-nehemiah-navy px-4 py-4 text-white">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold">Current sale</h2>
                  {cart.length > 0 ? (
                    <button
                      type="button"
                      onClick={clearCart}
                      className="text-xs font-medium text-slate-300 underline-offset-2 hover:text-white hover:underline"
                    >
                      Clear all
                    </button>
                  ) : null}
                </div>
                <p className="mt-1 text-sm text-slate-300">{cartCount} line items</p>
              </div>

              <div className="max-h-[min(42vh,320px)] overflow-y-auto p-4">
                {cart.length === 0 ? (
                  <p className="py-8 text-center text-sm text-nehemiah-text-muted">
                    Cart is empty. Select items from the catalog.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {cart.map((line) => (
                      <li
                        key={`${line.lineType}-${line.id}`}
                        className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-nehemiah-text">
                            {line.name}
                          </p>
                          <label className="mt-1 flex items-center gap-1.5 text-xs text-nehemiah-text-muted">
                            <span className="shrink-0">Unit ₱</span>
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              inputMode="decimal"
                              className="w-[5.5rem] rounded-md border border-nehemiah-border bg-white px-2 py-1 text-sm font-medium text-nehemiah-text"
                              value={line.price}
                              onChange={(e) => setLinePrice(line.lineType, line.id, e.target.value)}
                              aria-label={`Unit price for ${line.name}`}
                            />
                            {Math.abs(line.price - line.listPrice) > 0.009 ? (
                              <span className="text-[10px] font-medium text-amber-800" title="Differs from catalog">
                                manual
                              </span>
                            ) : null}
                          </label>
                          <div className="mt-2 inline-flex items-center rounded-lg bg-white ring-1 ring-nehemiah-border">
                            <button
                              type="button"
                              aria-label={`Decrease ${line.name}`}
                              className="px-2.5 py-1 text-sm font-semibold text-nehemiah-text-muted hover:text-nehemiah-text"
                              onClick={() => adjustQty(line.lineType, line.id, -1)}
                            >
                              −
                            </button>
                            <span className="min-w-[2rem] text-center text-sm font-semibold">
                              {line.qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase ${line.name}`}
                              className="px-2.5 py-1 text-sm font-semibold text-nehemiah-blue"
                              onClick={() => adjustQty(line.lineType, line.id, 1)}
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <p className="shrink-0 text-sm font-semibold text-nehemiah-text">
                          {formatPhp(line.price * line.qty)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border-t border-slate-100 bg-slate-50/80 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-nehemiah-text-muted">
                  Payment method
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {PAYMENT_CHANNELS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setChannel(c.id)}
                      className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                        channel === c.id
                          ? "bg-nehemiah-blue text-white shadow-sm"
                          : "bg-white text-nehemiah-text ring-1 ring-nehemiah-border hover:bg-slate-50"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <dl className="mt-4 flex items-end justify-between gap-2">
                  <dt className="text-sm text-nehemiah-text-muted">Total due</dt>
                  <dd className="text-2xl font-bold tracking-tight text-nehemiah-text">
                    {formatPhp(total)}
                  </dd>
                </dl>

                <button
                  type="button"
                  disabled={
                    checkingOut ||
                    cart.length === 0 ||
                    total <= 0 ||
                    !activeBranchId ||
                    cart.some((l) => l.price < 0 || !Number.isFinite(l.price))
                  }
                  className="mt-4 w-full rounded-xl bg-nehemiah-blue py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-nehemiah-blue-hover disabled:cursor-not-allowed disabled:opacity-45"
                  onClick={() => {
                    if (!activeBranchId) return;
                    setCheckingOut(true);
                    setCheckoutMsg(null);
                    const key = `pos-${activeBranchId}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
                    const lines = cart.map((line) => ({
                      line_type: line.lineType,
                      ...(line.lineType === "product"
                        ? { product_id: line.id }
                        : line.lineType === "service"
                          ? { service_id: line.id }
                          : { inventory_item_id: line.id }),
                      description: line.name,
                      quantity: line.qty,
                      unit_price: line.price,
                    }));
                    void checkoutOrder({
                      branchId: activeBranchId,
                      total,
                      channel,
                      idempotencyKey: key,
                      lines,
                    }).then((r) => {
                      setCheckingOut(false);
                      if (r.error) {
                        const text =
                          r.error.includes("insufficient stock")
                            ? "Insufficient stock for one or more items. Check inventory or service recipes."
                            : r.error;
                        setCheckoutMsg({ tone: "err", text });
                        return;
                      }
                      setCheckoutMsg({
                        tone: "ok",
                        text: `Sale complete. Reference ${r.paymentId?.slice(0, 8) ?? "—"}.`,
                      });
                      setCart([]);
                    });
                  }}
                >
                  {checkingOut ? "Processing payment…" : `Complete sale · ${PAYMENT_CHANNELS.find((c) => c.id === channel)?.label}`}
                </button>

                {!activeBranchId && !session?.isOwner ? (
                  <p className="mt-2 text-center text-xs text-amber-800">
                    Branch assignment required to sell.
                  </p>
                ) : null}

                {checkoutMsg ? (
                  <p
                    className={`mt-3 rounded-lg px-3 py-2 text-center text-xs font-medium ${
                      checkoutMsg.tone === "ok"
                        ? "bg-emerald-50 text-emerald-900"
                        : "bg-rose-50 text-rose-900"
                    }`}
                    role="status"
                  >
                    {checkoutMsg.text}
                  </p>
                ) : null}
              </div>
            </div>
          </aside>
        </div>
      ) : null}
    </Phase1PageLayout>
  );
}