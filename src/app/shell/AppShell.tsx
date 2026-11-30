import { Outlet } from "react-router-dom";
import { NavLink } from "react-router-dom";
import { useAuth } from "@/app/context/AuthContext";
import { navigationForSession, type NavItem } from "@/app/shell/nav";
import { OwnerAppLayout } from "@/app/shell/OwnerAppLayout";
import { BranchWorkspaceHeader } from "@/app/shell/BranchWorkspaceHeader";
import { SidebarUserFooter } from "@/app/shell/SidebarUserFooter";

function NavLinkItem({ item }: { item: NavItem }) {
  return (
    <NavLink
      to={item.to}
      className={({ isActive }) =>
        [
          "block rounded-md px-3 py-2 text-sm transition-colors",
          isActive
            ? "bg-nehemiah-gold font-semibold text-nehemiah-navy"
            : "text-slate-300 hover:bg-white/5 hover:text-nehemiah-gold-light",
        ].join(" ")
      }
    >
      {item.label}
    </NavLink>
  );
}

export function AppShell() {
  const { session, signOut } = useAuth();

  const items = session ? navigationForSession(session) : [];
  const isOwner = Boolean(session?.isOwner);

  if (isOwner) {
    return (
      <OwnerAppLayout>
        <Outlet />
      </OwnerAppLayout>
    );
  }

  return (
    <div className="flex min-h-full w-full">
      <aside className="flex w-64 shrink-0 flex-col bg-nehemiah-navy text-white">
        <div className="border-b border-white/10 px-4 py-5">
          <p className="text-xs font-medium uppercase tracking-wide text-nehemiah-gold">
            Nehemiah
          </p>
          <h1 className="mt-1 text-lg font-semibold leading-tight">Sales &amp; Services</h1>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Main">
          {items.map((item) => (
            <NavLinkItem key={item.to} item={item} />
          ))}
        </nav>

        <SidebarUserFooter onSignOut={() => void signOut()} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <BranchWorkspaceHeader />

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}