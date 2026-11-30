import { formatPhp } from "@/lib/format/money";
import type { TopServiceRow } from "@/types/ownerDashboard";

function MiniSparkline({ values }: { values: number[] }) {
  const width = 72;
  const height = 24;
  const max = Math.max(...values, 1);
  const min = Math.min(...values);
  const span = Math.max(max - min, 1);
  const step = width / Math.max(values.length - 1, 1);
  const points = values
    .map((v, i) => {
      const x = i * step;
      const y = height - ((v - min) / span) * height;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-6 w-[72px]" aria-hidden>
      <polyline fill="none" stroke="#d4af37" strokeWidth="2" points={points} />
    </svg>
  );
}

export function TopServicesTable({ rows }: { rows: TopServiceRow[] }) {
  return (
    <section className="rounded-2xl border border-nehemiah-border bg-white p-5 shadow-sm">
      <h3 className="text-base font-semibold text-nehemiah-text">Top performing services</h3>
      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="text-nehemiah-text-muted">
            <tr>
              <th className="px-2 py-2 font-medium">#</th>
              <th className="px-2 py-2 font-medium">Service</th>
              <th className="px-2 py-2 font-medium">Category</th>
              <th className="px-2 py-2 font-medium">Transactions</th>
              <th className="px-2 py-2 font-medium">Revenue</th>
              <th className="px-2 py-2 font-medium">Trend</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.rank} className="border-t border-nehemiah-border/70">
                <td className="px-2 py-3">{row.rank}</td>
                <td className="px-2 py-3 font-medium text-nehemiah-text">{row.name}</td>
                <td className="px-2 py-3 text-nehemiah-text-muted">{row.category}</td>
                <td className="px-2 py-3">{row.transactions.toLocaleString("en-PH")}</td>
                <td className="px-2 py-3">{formatPhp(row.revenue)}</td>
                <td className="px-2 py-3">
                  <MiniSparkline values={row.trend} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}