export type FinanceKpi = {
  id: string;
  label: string;
  value: number;
  format: "currency" | "percent";
  helper?: string;
};

export type ExpenseCategoryRow = {
  category: string;
  amount: number;
  sharePercent: number;
};

export type RecentExpenseRow = {
  id: string;
  date: string;
  branchCode: string;
  category: string;
  description: string;
  amount: number;
  status: "posted" | "pending";
};

export type OwnerFinanceViewModel = {
  dateRangeLabel: string;
  branchOptions: { code: string; label: string }[];
  kpis: FinanceKpi[];
  expenseCategories: ExpenseCategoryRow[];
  recentExpenses: RecentExpenseRow[];
  notes: string[];
};