import { NavLink } from "react-router-dom";
import { OWNER_SIDEBAR_NAV, type OwnerNavItem } from "@/app/shell/ownerNav";

function OwnerNavLink({
  item,
  onNavigate,
}: {
  item: OwnerNavItem;
  onNavigate?: () => void;
}) {
  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      className={({ isActive }) =>
        [
          "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-colors",
          isActive
            ? "bg-nehemiah-gold font-semibold text-nehemiah-navy shadow-md shadow-black/40"
            : "text-slate-300 hover:bg-white/5 hover:text-nehemiah-gold-light",
        ].join(" ")
      }
    >
      <span>{item.label}</span>
      {item.badgeLabel ? (
        <span className="rounded-full bg-rose-500/90 px-1.5 text-[10px] font-semibold uppercase tracking-wide text-white">
          {item.badgeLabel}
        </span>
      ) : null}
    </NavLink>
  );
}

export function OwnerSidebar({
  userLabel,
  roleLabel,
  className = "",
  onNavigate,
  onSignOut,
}: {
  userLabel: string;
  roleLabel: string;
  className?: string;
  onNavigate?: () => void;
  onSignOut?: () => void;
}) {
  const initials = userLabel
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <aside
      className={`flex w-[min(270px,85vw)] shrink-0 flex-col border-r border-nehemiah-gold/20 bg-nehemiah-navy text-white transition-transform duration-200 lg:w-[270px] ${className}`}
    >
      <div className="border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-nehemiah-gold text-xs font-bold text-nehemiah-navy">
            NSS
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight">Nehemiah Sales</p>
            <p className="text-xs text-slate-400">&amp; Services Corp.</p>
          </div>
        </div>
        <p className="mt-3 text-[11px] text-slate-400">Printing &amp; Supplies System</p>
      </div>

      <nav className="flex-1 overflow-y-auto p-3" aria-label="Owner navigation">
        {OWNER_SIDEBAR_NAV.map((section) => (
          <div key={section.title ?? "main"} className="mb-4">
            {section.title ? (
              <div className="mb-2 px-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  {section.title}
                </p>
                {section.hint ? (
                  <p className="mt-1 text-[10px] leading-snug text-slate-500">{section.hint}</p>
                ) : null}
              </div>
            ) : null}
            <div className="space-y-1">
              {section.items.map((item) => (
                <OwnerNavLink
                  key={`${section.title}-${item.to}-${item.label}`}
                  item={item}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-nehemiah-gold to-amber-200 text-sm font-bold text-nehemiah-navy shadow-inner">
            {initials || "OW"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{userLabel}</p>
            <p className="truncate text-xs text-slate-400">{roleLabel}</p>
          </div>
        </div>
        {onSignOut ? (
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
        ) : null}
      </div>
    </aside>
  );
}