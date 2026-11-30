import { useAuth } from "@/app/context/AuthContext";

function roleLabelForSession(session: NonNullable<ReturnType<typeof useAuth>["session"]>) {
  if (session.isOwner) return "Owner";
  const m = session.memberships.find((x) => x.isActive);
  if (!m) return "Signed in";
  if (m.role === "branch_admin") return "Branch admin";
  return "Staff";
}

function displayName(email: string) {
  const local = email.split("@")[0] ?? email;
  return local.replace(/\./g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function SidebarUserFooter({ onSignOut }: { onSignOut: () => void }) {
  const { session } = useAuth();
  const email = session?.email ?? "";
  const initials = email
    ? email
        .slice(0, 2)
        .toUpperCase()
    : "?";
  const name = email ? displayName(email) : "Not signed in";
  const role = session ? roleLabelForSession(session) : "";

  return (
    <div className="border-t border-nehemiah-gold/20 bg-nehemiah-charcoal/40 p-4">
      <div className="flex items-center gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-nehemiah-gold to-amber-300 text-sm font-bold text-nehemiah-navy shadow-md ring-1 ring-white/10"
          aria-hidden
        >
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">{name}</p>
          <p className="truncate text-xs text-slate-400">{role}</p>
          {email ? (
            <p className="mt-0.5 truncate text-[11px] text-slate-500" title={email}>
              {email}
            </p>
          ) : null}
        </div>
      </div>
      <button
        type="button"
        onClick={onSignOut}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-nehemiah-gold/60 bg-nehemiah-gold/10 px-4 py-2.5 text-sm font-semibold text-nehemiah-gold shadow-sm transition hover:border-nehemiah-gold hover:bg-nehemiah-gold hover:text-nehemiah-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nehemiah-gold"
      >
        <svg
          className="h-4 w-4 shrink-0 opacity-90"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
        Sign out
      </button>
    </div>
  );
}