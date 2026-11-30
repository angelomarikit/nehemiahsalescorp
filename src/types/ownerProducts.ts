export type ProductCategoryMetric = {
  id: string;
  name: string;
  unitsSold: number;
  revenue: number;
  sharePercent: number;
  color: string;
};

export type TopProductRow = {
  rank: number;
  sku: string;
  name: string;
  categoryId: string;
  branchCode: string;
  unitsSold: number;
  revenue: number;
  inventorySku: string | null;
  inventoryLinked: boolean;
};

export type OwnerProductsViewModel = {
  dateRangeLabel: string;
  branchOptions: { code: string; label: string }[];
  categories: ProductCategoryMetric[];
  topProducts: TopProductRow[];
};