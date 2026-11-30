import { useState } from "react";
import { Phase1PageLayout } from "@/components/phase1/Phase1PageLayout";
import { JobOrdersPanel } from "@/components/phase2/JobOrdersPanel";
import { OperationalBranchChip } from "@/components/OperationalBranchChip";

export function JobsPage() {
  const [refresh, setRefresh] = useState(0);
  return (
    <Phase1PageLayout
      pageId="1.18"
      title="Job orders"
      subtitle="Create jobs for print/ID work · deduct materials when production completes."
      scopeLabel="Shared jobs · operational branch required"
    >
      <OperationalBranchChip />
      <JobOrdersPanel key={refresh} onChanged={() => setRefresh((n) => n + 1)} />
    </Phase1PageLayout>
  );
}