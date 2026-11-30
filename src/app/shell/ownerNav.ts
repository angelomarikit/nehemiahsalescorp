export type OwnerNavItem = {
  label: string;
  to: string;
  pageId?: string;
  badgeLabel?: string;
  /** Needs operational branch selected (POS / jobs / acting as admin). */
  operational?: boolean;
};

export type OwnerNavSection = {
  title?: string;
  hint?: string;
  items: OwnerNavItem[];
};

/** Owner sidebar: consolidated analytics first, operational tools second. */
export const OWNER_SIDEBAR_NAV: OwnerNavSection[] = [
  {
    title: "All branches",
    hint: "Progress and comparison across Bayombong & Bambang",
    items: [
      { label: "Dashboard", to: "/owner/dashboard", pageId: "1.01" },
      { label: "Branches", to: "/owner/branches", pageId: "1.02" },
      { label: "Inventory", to: "/owner/inventory", pageId: "1.03" },
      { label: "Service analytics", to: "/owner/services", pageId: "1.04" },
      { label: "Products", to: "/owner/products", pageId: "1.05" },
      { label: "Finance", to: "/owner/finance", pageId: "1.06" },
      { label: "Activity", to: "/owner/activity", pageId: "1.10" },
    ],
  },
  {
    title: "Branch operations",
    hint: "Select an operational branch in the bar above",
    items: [
      { label: "Point of Sale", to: "/pos", pageId: "1.17", operational: true },
      { label: "Services & materials", to: "/services", pageId: "1.13", operational: true },
      { label: "Job Orders", to: "/jobs", pageId: "1.18", operational: true },
    ],
  },
  {
    title: "Management",
    items: [
      { label: "Users & Roles", to: "/owner/users", pageId: "1.09" },
      { label: "Product ↔ inventory", to: "/admin/products", pageId: "1.14" },
      { label: "Settings", to: "/owner/settings", pageId: "1.11" },
    ],
  },
];