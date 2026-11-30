import { getSupabaseClient } from "@/lib/supabase/client";

type OwnerListUsersRow = {
  user_id: string;
  email: string;
  full_name: string | null;
  is_owner: boolean;
  branch_labels: string;
  role_labels: string;
};

export type OwnerUserRow = {
  userId: string;
  email: string;
  fullName: string | null;
  isOwner: boolean;
  branchLabels: string;
  roleLabels: string;
};

export async function fetchOwnerUserDirectory(): Promise<OwnerUserRow[]> {
  const supabase = getSupabaseClient();

  const { data, error } = await supabase.rpc("owner_list_users");

  if (error) {
    if (error.code === "PGRST202" || error.message.includes("owner_list_users")) {
      throw new Error(
        "Database not updated: apply migration 20251129184000_owner_user_directory_rpc.sql in Supabase, then retry.",
      );
    }
    throw new Error(error.message);
  }

  const rows = (data ?? []) as OwnerListUsersRow[];

  if (rows.length === 0) {
    return [];
  }

  return rows.map((row) => ({
    userId: row.user_id,
    email: row.email,
    fullName: row.full_name,
    isOwner: row.is_owner,
    branchLabels: row.branch_labels,
    roleLabels: row.role_labels,
  }));
}