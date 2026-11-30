import { getSupabaseClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database";

export type LiveBranchRow = Database["public"]["Tables"]["branches"]["Row"] & {
  staffCount: number;
  adminCount: number;
};

const BRANCH_LOCATION: Record<string, string> = {
  "NVSU-BAYOMBONG": "Bayombong, Nueva Vizcaya",
  "NVSU-BAMBANG": "Bambang, Nueva Vizcaya",
};

export function branchLocationLabel(code: string): string {
  return BRANCH_LOCATION[code] ?? "Location not configured";
}

export async function fetchActiveBranchesWithCounts(): Promise<LiveBranchRow[]> {
  const supabase = getSupabaseClient();

  const { data: branches, error: branchError } = await supabase
    .from("branches")
    .select("id, code, name, is_active, created_at, updated_at")
    .eq("is_active", true)
    .order("name");

  if (branchError) {
    throw branchError;
  }

  const { data: memberships, error: membershipError } = await supabase
    .from("branch_memberships")
    .select("branch_id, role")
    .eq("is_active", true);

  if (membershipError) {
    throw membershipError;
  }

  type MemberPick = { branch_id: string; role: "owner" | "branch_admin" | "staff" };
  const rows = (branches ?? []) as Omit<LiveBranchRow, "staffCount" | "adminCount">[];
  const memberRows = (memberships ?? []) as MemberPick[];

  return rows.map((branch) => {
    const forBranch = memberRows.filter((m) => m.branch_id === branch.id);
    return {
      ...branch,
      staffCount: forBranch.filter((m) => m.role === "staff").length,
      adminCount: forBranch.filter((m) => m.role === "branch_admin").length,
    };
  });
}