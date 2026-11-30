type FoundationPlaceholderProps = {
  pageId: string;
  title: string;
  route: string;
};

export function FoundationPlaceholder({ title }: FoundationPlaceholderProps) {
  return (
    <section className="max-w-3xl">
      <p className="text-xs font-medium uppercase tracking-wide text-nehemiah-gold">
        Coming soon
      </p>
      <h2 className="mt-2 text-2xl font-semibold text-nehemiah-text">{title}</h2>
      <p className="mt-3 text-nehemiah-text-muted">
        This area is not available yet. Please use the menu or contact your administrator.
      </p>
    </section>
  );
}