type TabKey = "services" | "products" | "low-stock" | "transactions" | "expenses";

const TABS: { key: TabKey; label: string }[] = [
  { key: "services", label: "Top Services" },
  { key: "products", label: "Top Products" },
  { key: "low-stock", label: "Low Stock" },
  { key: "transactions", label: "Recent Transactions" },
  { key: "expenses", label: "Expenses" },
];

export function DashboardInsightTabs({
  active,
  lowStockCount,
  onChange,
}: {
  active: TabKey;
  lowStockCount: number;
  onChange: (tab: TabKey) => void;
}) {
  return (
    <div
      className="flex gap-2 overflow-x-auto rounded-xl border border-nehemiah-border bg-white p-1 shadow-sm [-webkit-overflow-scrolling:touch]"
      role="tablist"
      aria-label="Dashboard insight tabs"
    >
      {TABS.map((tab) => {
        const label =
          tab.key === "low-stock" ? `${tab.label} (${lowStockCount})` : tab.label;
        const isActive = active === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.key)}
            className={[
              "shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-nehemiah-navy text-nehemiah-gold shadow-sm"
                : "text-nehemiah-text-muted hover:text-nehemiah-text",
            ].join(" ")}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export type { TabKey };