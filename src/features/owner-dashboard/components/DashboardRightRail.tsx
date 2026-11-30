import { Link } from "react-router-dom";
import type {
  BusinessOverviewStat,
  DashboardAlert,
  QuickAction,
} from "@/types/ownerDashboard";

export function DashboardRightRail({
  overviewStats,
  alerts,
  quickActions,
}: {
  overviewStats: BusinessOverviewStat[];
  alerts: DashboardAlert[];
  quickActions: QuickAction[];
}) {
  const alertTone: Record<DashboardAlert["tone"], string> = {
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    info: "border-nehemiah-gold/30 bg-nehemiah-gold-light/40 text-nehemiah-text",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  };

  return (
    <aside className="flex w-full flex-col gap-4">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-nehemiah-text">Business overview</h3>
        <ul className="mt-3 space-y-2 text-sm">
          {overviewStats.map((stat) => (
            <li key={stat.label} className="flex items-center justify-between gap-3">
              <span className="text-nehemiah-text-muted">{stat.label}</span>
              <span className="font-medium text-nehemiah-text">{stat.value}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-nehemiah-text">Alerts &amp; reminders</h3>
        <ul className="mt-3 space-y-2">
          {alerts.map((alert) => (
            <li
              key={alert.id}
              className={`rounded-lg border px-3 py-2 text-xs ${alertTone[alert.tone]}`}
            >
              <p className="font-semibold">{alert.title}</p>
              <p className="mt-1 opacity-90">{alert.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-nehemiah-text">Quick actions</h3>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {quickActions.map((action) => (
            <Link
              key={action.id}
              to={action.to}
              className={`rounded-lg px-3 py-3 text-center text-xs font-semibold text-white ${action.colorClass} hover:opacity-95`}
            >
              {action.label}
            </Link>
          ))}
        </div>
      </section>
    </aside>
  );
}