import { userFacingError } from "@/lib/copy/userFacing";

export function Phase1Error({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
      <p>{userFacingError(message)}</p>
      {onRetry ? (
        <button type="button" className="mt-2 text-nehemiah-blue underline" onClick={onRetry}>
          Retry
        </button>
      ) : null}
    </div>
  );
}

export function Phase1Empty({ message }: { message: string }) {
  return (
    <p className="rounded-lg border border-dashed border-nehemiah-border bg-white p-8 text-center text-sm text-nehemiah-text-muted">
      {message}
    </p>
  );
}

function LoaderSpinner({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const dim = size === "sm" ? "h-8 w-8" : size === "lg" ? "h-14 w-14" : "h-11 w-11";
  const inner = size === "sm" ? "m-[5px]" : size === "lg" ? "m-[9px]" : "m-[7px]";
  return (
    <div className={`relative ${dim}`} role="presentation">
      <div
        className={`nehemiah-loader-ring absolute inset-0 rounded-full border-2 border-nehemiah-gold/25 border-t-nehemiah-gold border-r-nehemiah-gold-dim`}
      />
      <div className={`absolute inset-0 ${inner} rounded-full bg-white shadow-inner ring-1 ring-nehemiah-border`} />
      <div
        className={`nehemiah-loader-ring absolute inset-0 rounded-full border-2 border-transparent border-b-nehemiah-gold/50`}
        style={{ animationDirection: "reverse", animationDuration: "1.2s" }}
      />
    </div>
  );
}

function LoaderSkeletonBarsInner() {
  return (
    <div className="mt-4 w-full max-w-xs space-y-2" aria-hidden>
      <div className="nehemiah-loader-shimmer h-2 w-full rounded-full" />
      <div className="nehemiah-loader-shimmer h-2 w-[85%] rounded-full opacity-80" />
      <div className="nehemiah-loader-shimmer h-2 w-[60%] rounded-full opacity-60" />
    </div>
  );
}

export type Phase1LoadingVariant = "inline" | "card" | "page" | "fullscreen";

export function Phase1Loading({
  label = "Loading",
  sublabel = "Please wait…",
  variant = "page",
  className = "",
}: {
  label?: string;
  sublabel?: string;
  variant?: Phase1LoadingVariant;
  className?: string;
}) {
  const spinnerSize = variant === "inline" ? "sm" : variant === "fullscreen" ? "lg" : "md";

  const core = (
    <div
      className="flex flex-col items-center text-center"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <LoaderSpinner size={spinnerSize} />
      <p className="nehemiah-loader-pulse mt-4 text-sm font-semibold text-nehemiah-text">{label}</p>
      {variant !== "inline" ? (
        <p className="mt-1 max-w-[16rem] text-xs text-nehemiah-text-muted">{sublabel}</p>
      ) : null}
      {variant === "card" || variant === "page" || variant === "fullscreen" ? (
        <LoaderSkeletonBarsInner />
      ) : null}
    </div>
  );

  if (variant === "inline") {
    return (
      <div className={`flex items-center gap-3 py-2 ${className}`}>
        <LoaderSpinner size="sm" />
        <span className="text-sm font-medium text-nehemiah-text-muted">{label}</span>
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div
        className={`rounded-2xl border border-nehemiah-border bg-white px-8 py-10 shadow-sm ${className}`}
      >
        {core}
      </div>
    );
  }

  if (variant === "fullscreen") {
    return (
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center bg-nehemiah-workspace/90 backdrop-blur-sm ${className}`}
      >
        <div className="rounded-2xl border border-nehemiah-gold/20 bg-white px-10 py-12 shadow-xl ring-1 ring-nehemiah-border">
          <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-nehemiah-gold">
            Nehemiah
          </div>
          {core}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex min-h-[min(40vh,320px)] items-center justify-center py-12 ${className}`}>
      {core}
    </div>
  );
}