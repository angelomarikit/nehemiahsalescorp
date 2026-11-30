export const APP_ROLES = ["owner", "branch_admin", "staff"] as const;
export type AppRole = (typeof APP_ROLES)[number];

export type StaffPermissions = {
  pos?: boolean;
  jobs?: boolean;
  /** Link products ↔ inventory and service material recipes. */
  catalog?: boolean;
};

export type BranchSummary = {
  id: string;
  code: string;
  name: string;
};

export type BranchMembership = {
  branchId: string;
  role: AppRole;
  isActive: boolean;
  permissions: StaffPermissions;
};

export type AuthSessionState = {
  userId: string;
  email: string | null;
  isOwner: boolean;
  memberships: BranchMembership[];
};