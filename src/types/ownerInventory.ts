export type InventoryStockRow = {
  sku: string;
  name: string;
  category: string;
  unit: string;
  onHand: number;
  reorderAt: number;
  status: "ok" | "low" | "critical";
  posProductSku: string | null;
  posProductName: string | null;
};

export type BranchInventorySnapshot = {
  branchCode: string;
  branchId: string | null;
  branchName: string;
  totalSkus: number;
  lowStockCount: number;
  inventoryValuePreview: number;
  rows: InventoryStockRow[];
};

export type OwnerInventoryViewModel = {
  headline: string;
  branches: [BranchInventorySnapshot, BranchInventorySnapshot];
};