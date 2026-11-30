import { useState } from "react";
import { Phase1PageLayout } from "@/components/phase1/Phase1PageLayout";
import { AddServiceForm } from "@/components/phase2/AddServiceForm";
import { ServiceCardsGrid } from "@/components/phase2/ServiceCardsGrid";
import { useAuth } from "@/app/context/AuthContext";

export function ServicesCatalogPage() {
  const [refresh, setRefresh] = useState(0);
  const [showAdd, setShowAdd] = useState(false);
  const { session } = useAuth();
  const scope =
    session?.isOwner
      ? "Owner · catalog & recipes"
      : session?.memberships.some((m) => m.role === "branch_admin" && m.isActive)
        ? "Branch admin"
        : "Staff · branch";

  return (
    <Phase1PageLayout
      pageId="1.13"
      title="Services offered"
      subtitle="Update list prices and attach all inventory items each service uses at POS and on jobs."
      scopeLabel={scope}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-nehemiah-gold/25 bg-gradient-to-r from-nehemiah-navy to-nehemiah-charcoal px-4 py-3 text-sm text-white">
        <p>
          <span className="font-semibold text-nehemiah-gold">Tip:</span> Yellow{" "}
          <span className="font-medium">Set up</span> means no materials yet — open the card and link
          stock SKUs (paper, film, ink, etc.).
        </p>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="shrink-0 rounded-lg border border-nehemiah-gold/50 px-3 py-1.5 text-xs font-semibold text-nehemiah-gold hover:bg-nehemiah-gold hover:text-nehemiah-navy"
        >
          {showAdd ? "Hide add form" : "+ New service"}
        </button>
      </div>

      {showAdd ? (
        <div className="mb-6">
          <AddServiceForm onSaved={() => setRefresh((n) => n + 1)} />
        </div>
      ) : null}

      <ServiceCardsGrid refreshKey={refresh} onRecipeSaved={() => setRefresh((n) => n + 1)} />
    </Phase1PageLayout>
  );
}