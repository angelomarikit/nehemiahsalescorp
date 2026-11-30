import type { ReactNode } from "react";

const DEFAULT_ROOT = "min-h-full bg-nehemiah-workspace p-3 sm:p-6";

export function Phase1PageLayout({
  title,
  subtitle,
  scopeLabel,
  children,
  showHeader = true,
  rootClassName = DEFAULT_ROOT,
}: {
  pageId?: string;
  children: ReactNode;
  title?: string;
  subtitle?: string;
  scopeLabel?: string;
  showHeader?: boolean;
  rootClassName?: string;
}) {
  const headerVisible = showHeader && title && scopeLabel;

  return (
    <div className={rootClassName}>
      {headerVisible ? (
        <header className="mb-4 rounded-2xl border border-nehemiah-border bg-white p-4 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-nehemiah-gold">
            {scopeLabel}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-nehemiah-text">{title}</h1>
          {subtitle ? (
            <p className="mt-2 text-sm text-nehemiah-text-muted">{subtitle}</p>
          ) : null}
        </header>
      ) : null}
      {children}
    </div>
  );
}