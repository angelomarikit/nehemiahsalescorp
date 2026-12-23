import { getSupabaseClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database";

export type LiveBranchRow = Database["public"]["Tables"]["branches"]["Row"] & {
  staffCount: number;
  adminCount: number;
};

const BRANCH_LOCATION: Record<string, string> = {
  "NVSU-BAYOMBONG": "Bayombong, Nueva Vizcaya",
  "NVSU-BAMBANG": "Bambang, Nueva Vizcaya",
  "NEHEMIAH-SUPPLIES-MAIN": "Supplies hub",
  "NEHEMIAH-PRODUCTION-MAIN": "Production hub",
};

export function branchLocationLabel(code: string): string {
  return BRANCH_LOCATION[code] ?? "Location not configured";
}

/** Use `branches.name` from the API when available; this maps stable codes for tables/RPC labels. */
export function branchNameFromCode(code: string): string {
  const known: Record<string, string> = {
    "NVSU-BAYOMBONG": "NVSU BAYOMBONG",
    "NVSU-BAMBANG": "NVSU BAMBANG",
    "NEHEMIAH-SUPPLIES-MAIN": "Supplies Main",
    "NEHEMIAH-PRODUCTION-MAIN": "Production Main",
  };
  if (known[code]) return known[code];
  if (code.startsWith("NVSU-")) {
    return `NVSU ${code.slice("NVSU-".length).replace(/-/g, " ")}`;
  }
  return code.replace(/-/g, " ");
}

/** Single place for branch title casing (DB name is source of truth). */
export function displayBranchName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return name;
  if (/^nvsu\s+bayombong$/i.test(trimmed)) return "NVSU BAYOMBONG";
  if (/^nvsu\s+bambang$/i.test(trimmed)) return "NVSU BAMBANG";
  return trimmed;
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