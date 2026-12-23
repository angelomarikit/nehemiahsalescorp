import { useEffect, useState } from "react";
import { ExpenseDeleteButton } from "@/components/phase2/ExpenseDeleteButton";
import { fetchExpenseCategories } from "@/lib/data/phase2/catalogWrites";
import { updateExpense } from "@/lib/data/phase2/goLiveWrites";
import { userFacingError } from "@/lib/copy/userFacing";

export type ExpenseActionRow = {
  id: string;
  category: string;
  amount: number;
  expense_date: string;
};

function categorySelectValue(category: string, options: string[]) {
  return options.includes(category) ? category : "__custom__";
}

export function ExpenseRowActions({
  expense,
  onChanged,
}: {
  expense: ExpenseActionRow;
  onChanged?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [categoryOptions, setCategoryOptions] = useState<string[]>([
    "Supplies",
    "Utilities",
    "Miscellaneous",
  ]);
  const [category, setCategory] = useState(() =>
    categorySelectValue(expense.category, ["Supplies", "Utilities", "Miscellaneous"]),
  );
  const [customCategory, setCustomCategory] = useState(() =>
    categorySelectValue(expense.category, ["Supplies", "Utilities", "Miscellaneous"]) ===
    "__custom__"
      ? expense.category
      : "",
  );
  const [amount, setAmount] = useState(String(expense.amount));
  const [expenseDate, setExpenseDate] = useState(expense.expense_date);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void fetchExpenseCategories()
      .then((rows) => {
        if (rows.length > 0) setCategoryOptions(rows.map((r) => r.name));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!editing) return;
    setCategory(categorySelectValue(expense.category, categoryOptions));
    setCustomCategory(
      categorySelectValue(expense.category, categoryOptions) === "__custom__"
        ? expense.category
        : "",
    );
    setAmount(String(expense.amount));
    setExpenseDate(expense.expense_date);
    setMessage(null);
  }, [editing, expense, categoryOptions]);

  const close = () => {
    setEditing(false);
    setMessage(null);
  };

  return (
    <>
      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
        <button
          type="button"
          className="rounded-lg border border-nehemiah-border bg-white px-2.5 py-1 text-xs font-semibold text-nehemiah-navy hover:bg-slate-50"
          onClick={() => setEditing(true)}
        >
          Edit
        </button>
        <ExpenseDeleteButton expenseId={expense.id} onDeleted={onChanged} />
      </div>

      {editing ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-expense-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <form
            className="w-full max-w-md rounded-2xl border border-nehemiah-border bg-white p-4 shadow-lg"
            onSubmit={(e) => {
              e.preventDefault();
              const resolvedCategory =
                category === "__custom__" ? customCategory.trim() : category.trim();
              const parsedAmount = Number(amount);
              if (!resolvedCategory) {
                setMessage("Category is required.");
                return;
              }
              if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
                setMessage("Enter a valid amount greater than zero.");
                return;
              }
              setSaving(true);
              setMessage(null);
              void updateExpense({
                expenseId: expense.id,
                category: resolvedCategory,
                amount: parsedAmount,
                expenseDate: expenseDate || undefined,
              }).then((r) => {
                setSaving(false);
                if (r.error) {
                  setMessage(userFacingError(r.error));
                  return;
                }
                close();
                onChanged?.();
              });
            }}
          >
            <h3 id="edit-expense-title" className="text-sm font-semibold text-nehemiah-text">
              Edit expense
            </h3>
            <p className="mt-1 text-xs text-nehemiah-text-muted">
              Update category, amount, or date. Branch totals refresh after save.
            </p>
            <div className="mt-4 space-y-3">
              <label className="block text-sm">
                <span className="font-medium text-nehemiah-text">Category</span>
                <select
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-label="Expense category"
                >
                  {categoryOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                  <option value="__custom__">Other…</option>
                </select>
              </label>
              {category === "__custom__" ? (
                <label className="block text-sm">
                  <span className="font-medium text-nehemiah-text">Custom category</span>
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    aria-label="Custom expense category"
                  />
                </label>
              ) : null}
              <label className="block text-sm">
                <span className="font-medium text-nehemiah-text">Amount (₱)</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  aria-label="Expense amount in pesos"
                />
              </label>
              <label className="block text-sm">
                <span className="font-medium text-nehemiah-text">Date</span>
                <input
                  type="date"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  aria-label="Expense date"
                />
              </label>
            </div>
            {message ? (
              <p className="mt-3 text-sm text-red-700" role="alert">
                {message}
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-nehemiah-text"
                disabled={saving}
                onClick={close}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-nehemiah-navy px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}