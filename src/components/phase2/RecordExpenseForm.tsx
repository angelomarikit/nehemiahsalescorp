import { useEffect, useState } from "react";
import { useBranch } from "@/app/context/BranchContext";
import { recordExpense } from "@/lib/data/phase2/goLiveWrites";
import { fetchExpenseCategories } from "@/lib/data/phase2/catalogWrites";
import { userFacingError } from "@/lib/copy/userFacing";

export function RecordExpenseForm({ onSaved }: { onSaved?: () => void }) {
  const { activeBranchId } = useBranch();
  const [categoryOptions, setCategoryOptions] = useState<string[]>(["Supplies", "Utilities", "Miscellaneous"]);
  const [category, setCategory] = useState("Supplies");
  const [customCategory, setCustomCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetchExpenseCategories()
      .then((rows) => {
        if (rows.length > 0) {
          setCategoryOptions(rows.map((r) => r.name));
          setCategory(rows[0].name);
        }
      })
      .catch(() => {
        /* keep defaults if table not migrated yet */
      });
  }, []);

  if (!activeBranchId) {
    return (
      <p className="text-sm text-nehemiah-text-muted">
        Select an operational branch (owner POS) or sign in as branch admin to record expenses.
      </p>
    );
  }

  return (
    <form
      className="rounded-xl border border-nehemiah-border bg-slate-50 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);
        const resolvedCategory =
          category === "__custom__" ? customCategory.trim() : category.trim();
        const parsedAmount = Number(amount);
        if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
          setSaving(false);
          setMessage("Enter a valid amount greater than zero.");
          return;
        }
        void recordExpense({
          branchId: activeBranchId,
          category: resolvedCategory,
          amount: parsedAmount,
        }).then((r) => {
          setSaving(false);
          if (r.error) {
            setMessage(userFacingError(r.error));
            return;
          }
          setAmount("");
          setMessage("Expense posted.");
          onSaved?.();
        });
      }}
    >
      <h3 className="text-sm font-semibold">Record expense</h3>
      <p className="mt-1 text-xs text-nehemiah-text-muted">
        Choose a category and enter the amount in pesos (numbers only). Posted rows appear in the
        table below.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <label className="block text-sm sm:col-span-1">
          <span className="font-medium text-nehemiah-text">Category</span>
          <select
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Expense category"
          >
            {categoryOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value="__custom__">Other…</option>
          </select>
          {category === "__custom__" ? (
            <input
              className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              placeholder="Custom category"
            />
          ) : null}
        </label>
        <label className="block text-sm">
          <span className="font-medium text-nehemiah-text">Amount (₱)</span>
          <input
            type="number"
            min={0.01}
            step="0.01"
            required
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 1500"
            inputMode="decimal"
          />
        </label>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={
              saving ||
              !amount ||
              (category === "__custom__" ? !customCategory.trim() : !category.trim())
            }
            className="w-full rounded-lg bg-nehemiah-navy px-4 py-2 text-sm font-semibold text-nehemiah-gold disabled:opacity-50"
          >
            {saving ? "Saving…" : "Post expense"}
          </button>
        </div>
      </div>
      {message ? (
        <p
          className={`mt-2 text-sm ${
            message === "Expense posted." ? "text-emerald-800" : "text-red-700"
          }`}
          role="status"
        >
          {message}
        </p>
      ) : null}
    </form>
  );
}