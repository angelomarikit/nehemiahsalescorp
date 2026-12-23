import { primaryBranchAdminMembership, type AdminNavProfile } from "@/lib/auth/adminNavProfile";
import type { AuthSessionState } from "@/types/domain";

export type NavItem = {
  label: string;
  to: string;
  /** Shown on foundation placeholders only. */
  pageId?: string;
};

function staffPrimaryNav(session: AuthSessionState): NavItem[] {
  const staff = session.memberships.find((m) => m.role === "staff" && m.isActive);
  if (!staff) {
    return staffNav;
  }

  const items: NavItem[] = [];
  if (staff.permissions.pos) {
    items.push({ label: "POS", to: "/pos", pageId: "1.17" });
  }
  items.push({ label: "Dashboard", to: "/staff/dashboard", pageId: "1.27" });
  if (staff.permissions.jobs) {
    items.push({ label: "Jobs", to: "/jobs", pageId: "1.18" });
  }
  items.push(
    { label: "Services", to: "/services", pageId: "1.13" },
    { label: "Inventory", to: "/staff/inventory", pageId: "1.28" },
    { label: "Catalog links", to: "/staff/products", pageId: "1.29" },
    { label: "Settings", to: "/staff/settings", pageId: "1.31" },
  );
  return items;
}

export function navigationForSession(session: AuthSessionState): NavItem[] {
  if (session.isOwner) {
    return [...ownerNav, ...sharedNav];
  }

  const primary = session.memberships.find((m) => m.isActive);
  if (!primary) {
    return [];
  }

  if (primary.role === "branch_admin") {
    const profile = primaryBranchAdminMembership(session.memberships)?.permissions.adminNav ?? "full";
    const staff = session.memberships.find((m) => m.role === "staff" && m.isActive);
    const tail: NavItem[] = [];
    if (profile === "full" && staff?.permissions.jobs) {
      tail.push({ label: "Jobs", to: "/jobs", pageId: "1.18" });
    }
    return [...adminNavForProfile(profile), ...tail];
  }

  return staffPrimaryNav(session);
}

const ownerNav: NavItem[] = [
  { label: "Dashboard", to: "/owner/dashboard", pageId: "1.01" },
  { label: "Branches", to: "/owner/branches", pageId: "1.02" },
  { label: "Inventory", to: "/owner/inventory", pageId: "1.03" },
  { label: "Services", to: "/owner/services", pageId: "1.04" },
  { label: "Products", to: "/owner/products", pageId: "1.05" },
  { label: "Finance", to: "/owner/finance", pageId: "1.06" },
  { label: "Users", to: "/owner/users", pageId: "1.09" },
  { label: "Activity", to: "/owner/activity", pageId: "1.10" },
  { label: "Settings", to: "/owner/settings", pageId: "1.11" },
];

const adminNavFull: NavItem[] = [
  { label: "POS", to: "/pos", pageId: "1.17" },
  { label: "Services", to: "/services", pageId: "1.13" },
  { label: "Dashboard", to: "/admin/dashboard", pageId: "1.12" },
  { label: "Product ↔ stock", to: "/admin/products", pageId: "1.14" },
  { label: "Inventory", to: "/admin/inventory", pageId: "1.15" },
  { label: "Transfers", to: "/admin/transfers", pageId: "1.16" },
  { label: "Transactions", to: "/admin/transactions", pageId: "1.19" },
  { label: "Expenses", to: "/admin/expenses", pageId: "1.20" },
  { label: "Cash closing", to: "/admin/cash-closing", pageId: "1.21" },
  { label: "Staff", to: "/admin/staff", pageId: "1.22" },
  { label: "Settings", to: "/admin/settings", pageId: "1.26" },
];

const adminNavSupplies: NavItem[] = [
  { label: "Dashboard", to: "/admin/dashboard", pageId: "1.12" },
  { label: "Inventory", to: "/admin/inventory", pageId: "1.15" },
  { label: "Product catalog", to: "/admin/products", pageId: "1.14" },
  { label: "POS", to: "/pos", pageId: "1.17" },
  { label: "Expenses", to: "/admin/expenses", pageId: "1.20" },
  { label: "Cash closing", to: "/admin/cash-closing", pageId: "1.21" },
];

const adminNavProduction: NavItem[] = [
  { label: "POS", to: "/pos", pageId: "1.17" },
  { label: "Services", to: "/services", pageId: "1.13" },
  { label: "Dashboard", to: "/admin/dashboard", pageId: "1.12" },
  { label: "Inventory", to: "/admin/inventory", pageId: "1.15" },
  { label: "Expenses", to: "/admin/expenses", pageId: "1.20" },
  { label: "Cash closing", to: "/admin/cash-closing", pageId: "1.21" },
  { label: "Transfers", to: "/admin/transfers", pageId: "1.16" },
];

export function adminNavForProfile(profile: AdminNavProfile): NavItem[] {
  switch (profile) {
    case "supplies":
      return adminNavSupplies;
    case "production":
      return adminNavProduction;
    default:
      return adminNavFull;
  }
}

/** @deprecated use adminNavForProfile('full') */
export const adminNav = adminNavFull;

/** Fallback when no active staff membership row (should not happen in production). */
const staffNav: NavItem[] = [
  { label: "POS", to: "/pos", pageId: "1.17" },
  { label: "Dashboard", to: "/staff/dashboard", pageId: "1.27" },
  { label: "Services", to: "/services", pageId: "1.13" },
  { label: "Inventory", to: "/staff/inventory", pageId: "1.28" },
  { label: "Catalog links", to: "/staff/products", pageId: "1.29" },
  { label: "Settings", to: "/staff/settings", pageId: "1.31" },
];

const sharedNav: NavItem[] = [
  { label: "POS", to: "/pos", pageId: "1.17" },
  { label: "Jobs", to: "/jobs", pageId: "1.18" },
];