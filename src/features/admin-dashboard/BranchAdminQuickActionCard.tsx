import { Link } from "react-router-dom";

const ICONS = {
  pos: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z"
    />
  ),
  expense: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M2.25 18.75a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18.75v-1.5a2.25 2.25 0 00-2.25-2.25h-15a2.25 2.25 0 00-2.25 2.25v1.5zM4.5 15.75V4.5a.75.75 0 01.75-.75h9a.75.75 0 01.75.75v11.25"
    />
  ),
  inventory: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"
    />
  ),
  catalog: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"
    />
  ),
  payments: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z"
    />
  ),
} as const;

export type QuickActionIcon = keyof typeof ICONS;

export function BranchAdminQuickActionCard({
  to,
  title,
  description,
  icon,
}: {
  to: string;
  title: string;
  description: string;
  icon: QuickActionIcon;
}) {
  return (
    <Link
      to={to}
      className="group flex flex-col rounded-2xl border border-nehemiah-border bg-white p-5 shadow-sm transition hover:border-nehemiah-gold/50 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nehemiah-gold"
    >
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-nehemiah-navy/5 text-nehemiah-navy ring-1 ring-nehemiah-border transition group-hover:bg-nehemiah-gold/15 group-hover:text-nehemiah-navy group-hover:ring-nehemiah-gold/40">
        <svg
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          aria-hidden
        >
          {ICONS[icon]}
        </svg>
      </span>
      <span className="mt-4 text-base font-semibold text-nehemiah-text group-hover:text-nehemiah-navy">
        {title}
      </span>
      <span className="mt-1 text-sm leading-snug text-nehemiah-text-muted">{description}</span>
      <span className="mt-3 text-xs font-semibold uppercase tracking-wide text-nehemiah-gold-dim opacity-0 transition group-hover:opacity-100">
        Open →
      </span>
    </Link>
  );
}