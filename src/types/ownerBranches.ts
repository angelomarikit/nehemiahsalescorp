export type OwnerBranchRecord = {
  id: string | null;
  code: string;
  name: string;
  locationLabel: string;
  status: "operational" | "closed";
  managerLabel: string | null;
  staffCount: number;
  todayGrossPreview: number | null;
  lowStockCount: number;
};

export type OwnerBranchesViewModel = {
  headline: string;
  branches: OwnerBranchRecord[];
};