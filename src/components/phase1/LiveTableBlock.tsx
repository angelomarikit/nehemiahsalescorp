import { Phase1Empty, Phase1Error, Phase1Loading } from "@/components/phase1/Phase1States";
import { useAuth } from "@/app/context/AuthContext";
import { useLiveTable } from "@/hooks/useLiveTable";

export function LiveTableBlock({ pageId }: { pageId: string }) {
  const { isConfigured } = useAuth();
  const load = useLiveTable(pageId, isConfigured);

  if (load.status === "loading") return <Phase1Loading />;
  if (load.status === "error") {
    return <Phase1Error message={load.message} onRetry={load.refetch} />;
  }
  if (load.status === "empty") {
    return <Phase1Empty message="No rows in Supabase yet." />;
  }

  const table = load.table;
  return (
    <div className="overflow-x-auto rounded-2xl border border-nehemiah-border bg-white p-4">
      <table className="min-w-full text-sm">
        <thead className="text-xs text-nehemiah-text-muted">
          <tr>
            {table.columns.map((c) => (
              <th key={c} className="py-2 pr-4 text-left">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i} className="border-t border-slate-100">
              {row.map((cell, j) => (
                <td key={j} className="py-2 pr-4">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}