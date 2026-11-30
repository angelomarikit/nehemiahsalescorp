type FoundationPlaceholderProps = {
  pageId: string;
  title: string;
  route: string;
};

export function FoundationPlaceholder({
  pageId,
  title,
  route,
}: FoundationPlaceholderProps) {
  return (
    <section className="max-w-3xl">
      <p className="text-xs font-medium uppercase tracking-wide text-nehemiah-gold">
        Not implemented
      </p>
      <h2 className="mt-2 text-2xl font-semibold text-nehemiah-text">{title}</h2>
      <p className="mt-3 text-nehemiah-text-muted">
        Route <code className="text-sm">{route}</code> is reserved for approved page{" "}
        <strong>{pageId}</strong>. UI and live data will be built in a later cycle.
      </p>
      <div className="mt-6 rounded-lg border border-dashed border-nehemiah-border bg-nehemiah-surface p-4 text-sm text-nehemiah-text-muted">
        Foundation 0.2 provides routing, guards, and shell navigation only.
      </div>
    </section>
  );
}