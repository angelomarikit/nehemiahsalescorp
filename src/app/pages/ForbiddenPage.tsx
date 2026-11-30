import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/app/context/AuthContext";
import {
  defaultRedirectForSession,
  type AccessDenialReason,
} from "@/lib/auth/permissions";

const REASON_COPY: Record<AccessDenialReason, string> = {
  unauthenticated: "You must sign in to continue.",
  wrong_role: "This area is for a different role. Super Admin uses /owner; branch admin uses /admin; staff uses /staff.",
  owner_branch_required:
    "Choose Bayombong or Bambang in the Operational branch bar at the top, then open POS or Job Orders again. Services & materials does not require a branch.",
  staff_permission_required:
    "Your staff account does not have permission for this operation. Ask your branch admin to enable POS or jobs on your membership.",
  no_active_membership:
    "Your account has no active branch membership. Contact the owner to assign Bayombong or Bambang.",
};

export function ForbiddenPage() {
  const location = useLocation();
  const { session } = useAuth();
  const reason = (location.state as { reason?: AccessDenialReason } | null)?.reason;
  const from = (location.state as { from?: string } | null)?.from;
  const home = session ? defaultRedirectForSession(session) : "/login";

  return (
    <div className="flex min-h-full items-center justify-center p-6">
      <div className="max-w-lg rounded-xl border border-nehemiah-border bg-nehemiah-surface p-8 shadow-sm">
        <h1 className="text-2xl font-semibold text-nehemiah-text">Access denied</h1>
        <p className="mt-3 text-sm text-nehemiah-text-muted">
          {reason ? REASON_COPY[reason] : "You do not have access to this page."}
        </p>
        {from ? (
          <p className="mt-2 text-xs text-nehemiah-text-muted">
            Requested route: <code>{from}</code>
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to={home}
            className="inline-flex rounded-md bg-nehemiah-blue px-4 py-2 text-sm font-medium text-white hover:bg-nehemiah-blue-hover"
          >
            Go to my home
          </Link>
          {reason === "owner_branch_required" ? (
            <Link
              to="/owner/branches"
              className="inline-flex rounded-md border border-nehemiah-border px-4 py-2 text-sm font-medium text-nehemiah-text"
            >
              Choose branch
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}