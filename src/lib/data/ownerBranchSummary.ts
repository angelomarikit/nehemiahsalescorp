import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { branchLocationLabel } from "@/lib/data/branches";

export type OwnerBranchSummaryRow = {
  branchId: string;
  branchCode: string;
  branchName: string;
  grossSales: number;
  paymentTotal: number;
  expenseTotal: number;
  lowStockCount: number;
  openJobs: number;
  locationLabel: string;
};

export async function fetchOwnerBranchSummary(): Promise<OwnerBranchSummaryRow[]> {
  const supabase = getRelationalSupabase() as unknown as {
    rpc: (fn: string) => Promise<{ data: unknown; error: { message: string } | null }>;
  };
  const { data, error } = await supabase.rpc("owner_branch_summary");
  if (error) {
    if (error.message.includes("owner_branch_summary")) {
      throw new Error(
        "Apply migration 20251129230000_go_live_rpcs.sql (supabase db push --remote --yes).",
      );
    }
    throw error;
  }
  type Row = {
    branch_id: string;
    branch_code: string;
    branch_name: string;
    gross_sales: number;
    payment_total: number;
    expense_total: number;
    low_stock_count: number;
    open_jobs: number;
  };
  return ((data ?? []) as Row[]).map((r) => ({
    branchId: r.branch_id,
    branchCode: r.branch_code,
    branchName: r.branch_name,
    grossSales: Number(r.gross_sales),
    paymentTotal: Number(r.payment_total),
    expenseTotal: Number(r.expense_total),
    lowStockCount: Number(r.low_stock_count),
    openJobs: Number(r.open_jobs),
    locationLabel: branchLocationLabel(r.branch_code),
  }));
}