import { Phase1PageLayout } from "@/components/phase1/Phase1PageLayout";
import { LiveTableBlock } from "@/components/phase1/LiveTableBlock";
import { PayrollPostPanel } from "@/components/phase2/PayrollPostPanel";

const OWNER_SCOPE = "Super Admin · all branches";

export function OwnerPayrollPage() {
  return (
    <Phase1PageLayout
      pageId="1.07"
      title="Payroll overview"
      subtitle="Review payroll runs and post approved periods."
      scopeLabel={OWNER_SCOPE}
    >
      <LiveTableBlock pageId="1.07" />
      <PayrollPostPanel />
    </Phase1PageLayout>
  );
}

export function OwnerReportsPage() {
  return (
    <Phase1PageLayout
      pageId="1.08"
      title="Reports"
      subtitle="Sales readiness by branch from live order data."
      scopeLabel={OWNER_SCOPE}
    >
      <LiveTableBlock pageId="1.08" />
    </Phase1PageLayout>
  );
}

export function OwnerActivityPage() {
  return (
    <Phase1PageLayout
      pageId="1.10"
      title="Activity log"
      subtitle="Append-only audit trail."
      scopeLabel={OWNER_SCOPE}
    >
      <LiveTableBlock pageId="1.10" />
    </Phase1PageLayout>
  );
}

export function OwnerSettingsPage() {
  return (
    <Phase1PageLayout
      pageId="1.11"
      title="Owner settings"
      subtitle="Branch registry and status."
      scopeLabel={OWNER_SCOPE}
    >
      <LiveTableBlock pageId="1.11" />
    </Phase1PageLayout>
  );
}