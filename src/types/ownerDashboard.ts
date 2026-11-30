/** Read contract for page 1.01 — Owner dashboard (live wiring in Phase 2). */

export type DashboardDateRange = {
  start: string;
  end: string;
  label: string;
  preset?: string;
};

export type DashboardKpiMetric = {
  id: string;
  label: string;
  value: number;
  format: "currency" | "count";
  deltaPercent: number;
  deltaLabel: string;
  tone: "positive" | "negative" | "neutral";
};

export type BranchTrendSeries = {
  branchCode: string;
  branchName: string;
  color: string;
  points: number[];
};

export type BranchPerformanceCard = {
  branchCode: string;
  name: string;
  locationLabel: string;
  status: "operational" | "closed";
  revenue: number;
  sharePercent: number;
};

export type ServiceCategorySlice = {
  category: string;
  percent: number;
  color: string;
};

export type TopServiceRow = {
  rank: number;
  name: string;
  category: string;
  transactions: number;
  revenue: number;
  trend: number[];
};

export type BusinessOverviewStat = {
  label: string;
  value: string;
};

export type DashboardAlert = {
  id: string;
  tone: "warning" | "info" | "success";
  title: string;
  detail: string;
};

export type QuickAction = {
  id: string;
  label: string;
  to: string;
  colorClass: string;
};

export type DashboardTopProductRow = {
  rank: number;
  name: string;
  sku: string;
  unitsSold: number;
  revenue: number;
};

export type DashboardLowStockRow = {
  sku: string;
  name: string;
  branchCode: string;
  qty: number;
  status: "low" | "critical";
};

export type DashboardTransactionRow = {
  ref: string;
  at: string;
  branchCode: string;
  channel: string;
  amount: number;
};

export type DashboardExpenseRow = {
  id: string;
  date: string;
  branchCode: string;
  category: string;
  amount: number;
  status: "posted" | "pending";
};

export type OwnerDashboardViewModel = {
  greeting: string;
  subtitle: string;
  dateRange: DashboardDateRange;
  kpis: DashboardKpiMetric[];
  salesTrend: {
    labels: string[];
    series: BranchTrendSeries[];
  };
  branches: BranchPerformanceCard[];
  categories: ServiceCategorySlice[];
  topServices: TopServiceRow[];
  topProducts: DashboardTopProductRow[];
  lowStockItems: DashboardLowStockRow[];
  recentTransactions: DashboardTransactionRow[];
  recentExpenses: DashboardExpenseRow[];
  overviewStats: BusinessOverviewStat[];
  alerts: DashboardAlert[];
  quickActions: QuickAction[];
  lowStockCount: number;
};