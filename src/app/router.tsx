import { BrowserRouter, Route, Routes } from "react-router-dom";
import { BranchProvider } from "@/app/context/BranchContext";
import { AppShell } from "@/app/shell/AppShell";
import { RouteAccessGate } from "@/app/guards/RouteAccessGate";
import { LoginPage } from "@/app/pages/LoginPage";
import { ForbiddenPage } from "@/app/pages/ForbiddenPage";
import { HomeRedirect } from "@/app/pages/HomeRedirect";
import { NotFoundPage } from "@/app/pages/NotFoundPage";
import { OwnerDashboardPage } from "@/features/owner-dashboard/OwnerDashboardPage";
import { OwnerBranchesPage } from "@/features/owner-branches/OwnerBranchesPage";
import { OwnerInventoryPage } from "@/features/owner-inventory/OwnerInventoryPage";
import { OwnerServicesPage } from "@/features/owner-services/OwnerServicesPage";
import { OwnerProductsPage } from "@/features/owner-products/OwnerProductsPage";
import { OwnerFinancePage } from "@/features/owner-finance/OwnerFinancePage";
import {
  OwnerPayrollPage,
  OwnerReportsPage,
  OwnerActivityPage,
  OwnerSettingsPage,
} from "@/features/phase1/OwnerRemainingPages";
import { OwnerUsersPage } from "@/features/owner-users/OwnerUsersPage";
import {
  AdminDashboardPage,
  AdminServicesPage,
  AdminProductsPage,
  AdminInventoryPage,
  AdminTransfersPage,
  AdminTransactionsPage,
  AdminExpensesPage,
  AdminCashClosingPage,
  AdminStaffPage,
  AdminAttendancePage,
  AdminPayrollPage,
  AdminReportsPage,
  AdminSettingsPage,
} from "@/features/phase1/AdminPages";
import {
  StaffDashboardPage,
  StaffInventoryPage,
  StaffProductsPage,
  StaffAttendancePage,
  StaffSettingsPage,
} from "@/features/phase1/StaffPages";
import { PosPage } from "@/features/pos/PosPage";
import { JobsPage } from "@/features/jobs/JobsPage";
import { ServicesCatalogPage } from "@/features/services/ServicesCatalogPage";
export function AppRouter() {
  return (
    <BrowserRouter>
      <BranchProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forbidden" element={<ForbiddenPage />} />
        <Route path="/" element={<HomeRedirect />} />

        <Route
          element={
            <RouteAccessGate>
              <AppShell />
            </RouteAccessGate>
          }
        >
          <Route path="/owner/dashboard" element={<OwnerDashboardPage />} />
          <Route path="/owner/branches" element={<OwnerBranchesPage />} />
          <Route path="/owner/inventory" element={<OwnerInventoryPage />} />
          <Route path="/owner/services" element={<OwnerServicesPage />} />
          <Route path="/owner/products" element={<OwnerProductsPage />} />
          <Route path="/owner/finance" element={<OwnerFinancePage />} />
          <Route path="/owner/payroll" element={<OwnerPayrollPage />} />
          <Route path="/owner/reports" element={<OwnerReportsPage />} />
          <Route path="/owner/users" element={<OwnerUsersPage />} />
          <Route path="/owner/activity" element={<OwnerActivityPage />} />
          <Route path="/owner/settings" element={<OwnerSettingsPage />} />

          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/services" element={<AdminServicesPage />} />
          <Route path="/admin/products" element={<AdminProductsPage />} />
          <Route path="/admin/inventory" element={<AdminInventoryPage />} />
          <Route path="/admin/transfers" element={<AdminTransfersPage />} />
          <Route path="/admin/transactions" element={<AdminTransactionsPage />} />
          <Route path="/admin/expenses" element={<AdminExpensesPage />} />
          <Route path="/admin/cash-closing" element={<AdminCashClosingPage />} />
          <Route path="/admin/staff" element={<AdminStaffPage />} />
          <Route path="/admin/attendance" element={<AdminAttendancePage />} />
          <Route path="/admin/payroll" element={<AdminPayrollPage />} />
          <Route path="/admin/reports" element={<AdminReportsPage />} />
          <Route path="/admin/settings" element={<AdminSettingsPage />} />

          <Route path="/staff/dashboard" element={<StaffDashboardPage />} />
          <Route path="/staff/inventory" element={<StaffInventoryPage />} />
          <Route path="/staff/products" element={<StaffProductsPage />} />
          <Route path="/staff/attendance" element={<StaffAttendancePage />} />
          <Route path="/staff/settings" element={<StaffSettingsPage />} />

          <Route path="/pos" element={<PosPage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/services" element={<ServicesCatalogPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </BranchProvider>
    </BrowserRouter>
  );
}