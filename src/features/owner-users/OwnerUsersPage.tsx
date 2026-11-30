import { Phase1PageLayout } from "@/components/phase1/Phase1PageLayout";
import { Phase1Loading } from "@/components/phase1/Phase1States";
import { OwnerMembershipForm } from "@/components/phase2/OwnerMembershipForm";
import { useOwnerUsersLive } from "@/features/owner-users/useOwnerUsersLive";

const OWNER_SCOPE = "Super Admin · all branches";

export function OwnerUsersPage() {
  const loadState = useOwnerUsersLive();

  return (
    <Phase1PageLayout
      pageId="1.09"
      scopeLabel={OWNER_SCOPE}
      title="Users & roles"
      subtitle="Live directory — assign roles with owner_assign_membership (invite via Supabase Auth)."
    >
      <OwnerMembershipForm
        onAssigned={() => {
          if (loadState.status === "ready") void loadState.refetch();
        }}
      />
      {loadState.status === "loading" ? (
        <Phase1Loading variant="card" label="Loading users" sublabel="Roles and branch assignments" />
      ) : null}

      {loadState.status === "empty" ? (
        <p className="rounded-lg border border-dashed border-nehemiah-border bg-white p-8 text-center text-sm text-nehemiah-text-muted">
          No profiles yet. Create users in Supabase Auth and link profiles via bootstrap SQL.
        </p>
      ) : null}

      {loadState.status === "error" ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <p>{loadState.message}</p>
          <button
            type="button"
            className="mt-3 text-nehemiah-blue underline"
            onClick={loadState.refetch}
          >
            Retry
          </button>
        </div>
      ) : null}

      {loadState.status === "ready" ? (
        <div className="mt-4 space-y-3">
          <div className="overflow-x-auto rounded-2xl border border-nehemiah-border bg-white p-4">
          <table className="min-w-full text-sm">
            <thead className="text-xs text-nehemiah-text-muted">
              <tr>
                <th className="py-2 pr-4 text-left">Email</th>
                <th className="py-2 pr-4 text-left">Name</th>
                <th className="py-2 pr-4 text-left">Role</th>
                <th className="py-2 text-left">Branches</th>
              </tr>
            </thead>
            <tbody>
              {loadState.users.map((u) => (
                <tr key={u.userId} className="border-t border-slate-100">
                  <td className="py-2 pr-4 font-medium">{u.email}</td>
                  <td className="py-2 pr-4">{u.fullName ?? "—"}</td>
                  <td className="py-2 pr-4">
                    {u.isOwner ? "Super Admin" : u.roleLabels}
                  </td>
                  <td className="py-2">{u.isOwner ? "All branches" : u.branchLabels}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      ) : null}
    </Phase1PageLayout>
  );
}