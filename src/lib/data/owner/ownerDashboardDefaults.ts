import type { DashboardDateRange, OwnerDashboardViewModel } from "@/types/ownerDashboard";
import { currentMonthDateRange } from "@/lib/data/owner/ownerDateRange";

function greetingForHour(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function shortBranchLabel(name: string): string {
  return name.replace(/^NVSU\s+/i, "").trim() || name;
}

export type OwnerDashboardBranchScope = {
  branchId: string;
  branchName: string;
  branchCode: string;
} | null;

export function emptyOwnerDashboard(
  displayName?: string,
  branchScope?: OwnerDashboardBranchScope,
  dateRange: DashboardDateRange = currentMonthDateRange(),
): OwnerDashboardViewModel {
  const name = displayName?.trim() ? displayName : "Owner";
  const branchLabel = branchScope ? shortBranchLabel(branchScope.branchName) : null;
  const neutralKpi = (id: string, label: string, format: "currency" | "count") => ({
    id,
    label,
    value: 0,
    format,
    deltaPercent: 0,
    deltaLabel: "No prior period yet",
    tone: "neutral" as const,
  });

  return {
    greeting: branchLabel
      ? `${greetingForHour()}, ${name}! — ${branchLabel}`
      : `${greetingForHour()}, ${name}!`,
    subtitle: branchLabel
      ? `Performance at the ${branchLabel} branch.`
      : "Performance across all branches.",
    dateRange,
    kpis: [
      neutralKpi("gross", "Gross Sales", "currency"),
      neutralKpi("net", "Net Sales", "currency"),
      neutralKpi("expenses", "Total Expenses", "currency"),
      neutralKpi("profit", "Net Profit", "currency"),
      neutralKpi("tx", "Total Transactions", "count"),
    ],
    salesTrend: { labels: [], series: [] },
    branches: [],
    categories: [],
    topServices: [],
    topProducts: [],
    lowStockItems: [],
    recentTransactions: [],
    recentExpenses: [],
    overviewStats: [
      {
        label: branchLabel ? `Open jobs (${branchLabel})` : "Open jobs (all branches)",
        value: "0",
      },
      { label: "Low-stock SKUs", value: "0" },
      { label: "Active branches", value: "0" },
      { label: "Recorded payments", value: "0" },
    ],
    alerts: [],
    quickActions: [
      { id: "pos", label: "New Sale (POS)", to: "/pos", colorClass: "bg-nehemiah-gold text-nehemiah-navy" },
      { id: "job", label: "Create Job Order", to: "/jobs", colorClass: "bg-nehemiah-navy text-white" },
      { id: "product", label: "Products", to: "/owner/products", colorClass: "bg-nehemiah-navy text-white" },
      { id: "service", label: "Services", to: "/owner/services", colorClass: "bg-nehemiah-navy text-white" },
      { id: "expense", label: "Finance", to: "/owner/finance", colorClass: "bg-nehemiah-gold text-nehemiah-navy" },
      { id: "report", label: "Reports", to: "/owner/reports", colorClass: "bg-nehemiah-charcoal text-nehemiah-gold border border-nehemiah-gold/40" },
    ],
    lowStockCount: 0,
  };
}