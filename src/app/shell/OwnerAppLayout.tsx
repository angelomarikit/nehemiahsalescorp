import { useState, type ReactNode } from "react";
import { useAuth } from "@/app/context/AuthContext";
import { OwnerTopBar } from "@/app/shell/OwnerTopBar";
import { OwnerSidebar } from "@/app/shell/OwnerSidebar";

export function OwnerAppLayout({ children }: { children: ReactNode }) {
  const { session, signOut, authError, isConfigured } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const ownerUserLabel =
    session?.email?.split("@")[0]?.replace(/\./g, " ") ?? "Owner";
  const ownerRoleLabel = "Super Admin";

  return (
    <div className="flex min-h-full w-full bg-white">
      {mobileNavOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      ) : null}

      <OwnerSidebar
        userLabel={ownerUserLabel}
        roleLabel={ownerRoleLabel}
        onSignOut={() => void signOut()}
        className={
          mobileNavOpen
            ? "fixed inset-y-0 left-0 z-40 translate-x-0 shadow-2xl lg:relative lg:translate-x-0 lg:shadow-none"
            : "fixed inset-y-0 left-0 z-40 -translate-x-full lg:relative lg:translate-x-0"
        }
        onNavigate={() => setMobileNavOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-white/90 px-3 py-2.5 backdrop-blur lg:hidden">
          <button
            type="button"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold shadow-sm"
            onClick={() => setMobileNavOpen(true)}
          >
            Menu
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="rounded-xl border border-nehemiah-gold/50 bg-nehemiah-gold/15 px-3 py-2 text-sm font-semibold text-nehemiah-navy shadow-sm"
          >
            Sign out
          </button>
        </div>

        {!isConfigured || authError ? (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-950">
            {!isConfigured ? <p>Supabase not configured.</p> : null}
            {authError ? <p>{authError}</p> : null}
          </div>
        ) : null}

        <OwnerTopBar onSignOut={() => void signOut()} />

        <main className="min-h-0 flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
}