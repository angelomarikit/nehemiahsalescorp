export function CatalogSetupSteps() {
  const steps = [
    {
      n: 1,
      title: "Link products to inventory",
      detail: "Each POS product must point at a stock SKU so quantity deducts on checkout.",
    },
    {
      n: 2,
      title: "Set service recipes",
      detail: "List materials per service (e.g. paper per print). POS and jobs use these on deduct.",
    },
    {
      n: 3,
      title: "Sell at POS",
      detail: "Checkout writes order lines and reduces branch on-hand when stock is sufficient.",
    },
  ];

  return (
    <ol className="mb-4 grid gap-2 sm:grid-cols-3">
      {steps.map((s) => (
        <li
          key={s.n}
          className="rounded-xl border border-nehemiah-border bg-gradient-to-br from-white to-nehemiah-gold-light/20 p-3 text-sm"
        >
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-nehemiah-navy text-xs font-bold text-nehemiah-gold">
            {s.n}
          </span>
          <p className="mt-2 font-semibold text-nehemiah-text">{s.title}</p>
          <p className="mt-1 text-xs text-nehemiah-text-muted">{s.detail}</p>
        </li>
      ))}
    </ol>
  );
}