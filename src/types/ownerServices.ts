export type ServiceCategoryMetric = {
  id: string;
  name: string;
  revenue: number;
  transactions: number;
  sharePercent: number;
  color: string;
};

export type TopServiceMetric = {
  rank: number;
  name: string;
  categoryId: string;
  branchCode: string;
  revenue: number;
  transactions: number;
};

export type OwnerServicesViewModel = {
  dateRangeLabel: string;
  categories: ServiceCategoryMetric[];
  topServices: TopServiceMetric[];
  branchOptions: { code: string; label: string }[];
};