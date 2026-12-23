import { useState } from "react";
import { Phase1PageLayout } from "@/components/phase1/Phase1PageLayout";
import { Phase1Error, Phase1Loading } from "@/components/phase1/Phase1States";
import { useAuth } from "@/app/context/AuthContext";
import { BranchPerformancePanel } from "@/features/owner-dashboard/components/BranchPerformancePanel";
import {
  DashboardInsightTabs,
  type TabKey,
} from "@/features/owner-dashboard/components/DashboardInsightTabs";
import { DashboardInsightPanels } from "@/features/owner-dashboard/components/DashboardInsightPanels";
import { DashboardRightRail } from "@/features/owner-dashboard/components/DashboardRightRail";
import { MetricKpiCard } from "@/features/owner-dashboard/components/MetricKpiCard";
import { OwnerDashboardHeader } from "@/features/owner-dashboard/components/OwnerDashboardHeader";
import { OwnerWelcomeBanner } from "@/features/owner-dashboard/components/OwnerWelcomeBanner";
import { SalesTrendPanel } from "@/features/owner-dashboard/components/SalesTrendPanel";
import { useDashboardPeriod } from "@/features/owner-dashboard/hooks/useDashboardPeriod";
import { useOwnerDashboardData } from "@/features/owner-dashboard/hooks/useOwnerDashboardData";
import { LowStockAlertBanner } from "@/components/phase2/LowStockAlertBanner";

const OWNER_ROOT = "flex min-h-full flex-col bg-nehemiah-workspace";

export function OwnerDashboardPage() {
  const { session, ownerSelectedBranchId } = useAuth();
  const [tab, setTab] = useState<TabKey>("services");
  const displayName = session?.email?.split("@")[0]?.replace(/\./g, " ") ?? "Owner";
  const [period, setPeriod] = useDashboardPeriod();
  const loadState = useOwnerDashboardData(displayName, period);

  return (
    <Phase1PageLayout showHeader={false} rootClassName={OWNER_ROOT}>
      {loadState.status === "loading" ? (
        <div className="p-6">
          <Phase1Loading
            label="Loading dashboard"
            sublabel={
              ownerSelectedBranchId
                ? "Branch-specific KPIs and activity"
                : "KPIs and branch performance"
            }
          />
        </div>
      ) : null}

      {loadState.status === "error" ? (
        <div className="p-6">
          <Phase1Error message={loadState.message} />
        </div>
      ) : null}

      {loadState.status === "ready" ? (
        <>
          <OwnerDashboardHeader
            dateRange={period}
            displayName={displayName}
            onPeriodChange={setPeriod}
          />

          <div className="flex min-h-0 flex-1 flex-col xl:flex-row">
            <div className="min-w-0 flex-1 space-y-4 overflow-y-auto p-3 sm:space-y-6 sm:p-6">
              <OwnerWelcomeBanner
                greeting={loadState.data.greeting}
                subtitle={loadState.data.subtitle}
              />

              <LowStockAlertBanner inventoryPath="/owner/inventory" />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
                {loadState.data.kpis.map((metric) => (
                  <MetricKpiCard key={metric.id} metric={metric} />
                ))}
              </div>

              <div className="grid gap-4 xl:grid-cols-3">
                <div className="xl:col-span-2">
                  <SalesTrendPanel
                    labels={loadState.data.salesTrend.labels}
                    series={loadState.data.salesTrend.series}
                  />
                </div>
                <BranchPerformancePanel
                  branches={loadState.data.branches}
                  live={loadState.branchesLive}
                />
              </div>

              <DashboardInsightTabs
                active={tab}
                lowStockCount={loadState.data.lowStockCount}
                onChange={setTab}
              />

              <DashboardInsightPanels
                active={tab}
                data={loadState.data}
                onExpenseDeleted={loadState.refetch}
              />
            </div>

            <div className="shrink-0 border-t border-nehemiah-border p-3 sm:p-4 xl:w-[320px] xl:border-t-0 xl:border-l xl:pl-0">
              <DashboardRightRail
                overviewStats={loadState.data.overviewStats}
                alerts={loadState.data.alerts}
                quickActions={loadState.data.quickActions}
              />
            </div>
          </div>
        </>
      ) : null}
    </Phase1PageLayout>
  );
}