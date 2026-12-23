import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import type { CheckoutLine } from "@/lib/data/phase2/inventoryConsumption";

type RpcClient = {
  rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
};

function rpc() {
  return getRelationalSupabase() as unknown as RpcClient;
}

export async function checkoutOrder(params: {
  branchId: string;
  total: number;
  channel: string;
  idempotencyKey: string;
  customerName?: string;
  lines?: CheckoutLine[];
}): Promise<{ paymentId: string | null; error: string | null }> {
  const { data, error } = await rpc().rpc("checkout_order", {
    p_branch_id: params.branchId,
    p_total: params.total,
    p_channel: params.channel,
    p_idempotency_key: params.idempotencyKey,
    p_customer_name: params.customerName ?? null,
    p_lines: params.lines ?? [],
  });
  if (error) return { paymentId: null, error: error.message };
  return { paymentId: data as string, error: null };
}

function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function recordExpense(params: {
  branchId: string;
  category: string;
  amount: number;
  expenseDate?: string;
}): Promise<{ expenseId: string | null; error: string | null }> {
  const { data, error } = await rpc().rpc("record_expense", {
    p_branch_id: params.branchId,
    p_category: params.category,
    p_amount: params.amount,
    p_expense_date: params.expenseDate ?? todayIsoDate(),
  });
  if (error) return { expenseId: null, error: error.message };
  return { expenseId: data as string, error: null };
}

export async function deleteExpense(expenseId: string): Promise<{ error: string | null }> {
  const { error } = await rpc().rpc("delete_expense", { p_expense_id: expenseId });
  return { error: error?.message ?? null };
}

export async function updateExpense(params: {
  expenseId: string;
  category: string;
  amount: number;
  expenseDate?: string;
}): Promise<{ error: string | null }> {
  const { error } = await rpc().rpc("update_expense", {
    p_expense_id: params.expenseId,
    p_category: params.category,
    p_amount: params.amount,
    p_expense_date: params.expenseDate ?? null,
  });
  return { error: error?.message ?? null };
}

export async function completeStockTransfer(refCode: string): Promise<{ error: string | null }> {
  const { error } = await rpc().rpc("complete_stock_transfer", { p_ref_code: refCode });
  return { error: error?.message ?? null };
}

export async function postPayrollRun(runId: string): Promise<{ error: string | null }> {
  const { error } = await rpc().rpc("post_payroll_run", { p_run_id: runId });
  return { error: error?.message ?? null };
}

export async function ownerAssignMembership(params: {
  userId: string;
  branchId: string;
  role: "branch_admin" | "staff";
  permissions?: Record<string, unknown>;
}): Promise<{ membershipId: string | null; error: string | null }> {
  const { data, error } = await rpc().rpc("owner_assign_membership", {
    p_user_id: params.userId,
    p_branch_id: params.branchId,
    p_role: params.role,
    p_permissions: params.permissions ?? {},
  });
  if (error) return { membershipId: null, error: error.message };
  return { membershipId: data as string, error: null };
}