import type { BranchTrendSeries } from "@/types/ownerDashboard";

function toPolyline(points: number[], width: number, height: number, pad = 8) {
  const max = Math.max(...points, 1);
  const min = Math.min(...points);
  const span = Math.max(max - min, 1);
  const step = (width - pad * 2) / Math.max(points.length - 1, 1);

  return points
    .map((p, index) => {
      const x = pad + index * step;
      const y = height - pad - ((p - min) / span) * (height - pad * 2);
      return `${x},${y}`;
    })
    .join(" ");
}

export function SalesTrendPanel({
  labels,
  series,
}: {
  labels: string[];
  series: BranchTrendSeries[];
}) {
  const width = 520;
  const height = 200;

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-nehemiah-text">Sales trend</h3>
          <p className="text-sm text-nehemiah-text-muted">
            {series.length === 0
              ? "No trend rollup yet — KPIs and branch cards use live totals."
              : "Branch comparison (live series)"}
          </p>
        </div>
        <ul className="flex flex-wrap gap-3 text-xs">
          {series.map((s) => (
            <li key={s.branchCode} className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              {s.branchName}
            </li>
          ))}
        </ul>
      </div>

      {series.length === 0 ? (
        <p className="py-12 text-center text-sm text-nehemiah-text-muted">
          Trend chart appears when daily sales rollup is added — totals above are live.
        </p>
      ) : (
        <>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-52 w-full"
            role="img"
            aria-label="Sales trend chart"
          >
            {series.map((s) => (
              <g key={s.branchCode}>
                <polyline
                  fill="none"
                  stroke={s.color}
                  strokeWidth="3"
                  strokeLinecap="round"
                  points={toPolyline(s.points, width, height)}
                />
              </g>
            ))}
          </svg>
          <div className="mt-2 flex justify-between text-xs text-nehemiah-text-muted">
            {labels.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
        </>
      )}
    </section>
  );
}