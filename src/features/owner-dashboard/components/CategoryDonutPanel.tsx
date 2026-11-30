import type { ServiceCategorySlice } from "@/types/ownerDashboard";

function donutSegments(slices: ServiceCategorySlice[]) {
  let cursor = 0;
  return slices.map((slice) => {
    const start = cursor;
    cursor += slice.percent;
    return { ...slice, start, end: cursor };
  });
}

export function CategoryDonutPanel({ categories }: { categories: ServiceCategorySlice[] }) {
  const segments = donutSegments(categories);
  const gradient = segments
    .map((s) => `${s.color} ${s.start}% ${s.end}%`)
    .join(", ");
  const hasData = categories.length > 0;

  return (
    <section className="rounded-2xl border border-nehemiah-border bg-white p-5 shadow-sm">
      <h3 className="text-base font-semibold text-nehemiah-text">Sales by service category</h3>
      {!hasData ? (
        <p className="mt-4 text-sm text-nehemiah-text-muted">
          No category mix yet — counts appear when orders include service line items.
        </p>
      ) : (
      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-center">
        <div
          className="mx-auto h-40 w-40 shrink-0 rounded-full"
          style={{ background: `conic-gradient(${gradient})` }}
          role="img"
          aria-label="Category distribution chart"
        >
          <div className="m-[28%] flex h-[44%] w-[44%] items-center justify-center rounded-full bg-white text-center text-xs text-nehemiah-text-muted">
            Mix
          </div>
        </div>
        <ul className="flex-1 space-y-2 text-sm">
          {categories.map((item) => (
            <li key={item.category} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-nehemiah-text">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.category}
              </span>
              <span className="font-medium text-nehemiah-text">{item.percent}%</span>
            </li>
          ))}
        </ul>
      </div>
      )}
    </section>
  );
}