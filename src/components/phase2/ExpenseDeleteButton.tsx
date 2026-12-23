import { useState } from "react";
import { deleteExpense } from "@/lib/data/phase2/goLiveWrites";
import { userFacingError } from "@/lib/copy/userFacing";

export function ExpenseDeleteButton({
  expenseId,
  label = "Delete",
  onDeleted,
}: {
  expenseId: string;
  label?: string;
  onDeleted?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={busy}
        className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-50"
        onClick={() => {
          if (
            !window.confirm(
              "Delete this expense? This cannot be undone and will update branch totals.",
            )
          ) {
            return;
          }
          setBusy(true);
          setError(null);
          void deleteExpense(expenseId).then((r) => {
            setBusy(false);
            if (r.error) {
              setError(userFacingError(r.error));
              return;
            }
            onDeleted?.();
          });
        }}
      >
        {busy ? "…" : label}
      </button>
      {error ? (
        <span className="max-w-[12rem] text-right text-[10px] text-red-700" role="alert">
          {error}
        </span>
      ) : null}
    </span>
  );
}