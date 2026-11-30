import { useState } from "react";
import { useAuth } from "@/app/context/AuthContext";
import { ownerAssignMembership } from "@/lib/data/phase2/goLiveWrites";
import type { StaffPermissions } from "@/types/domain";

export function OwnerMembershipForm({ onAssigned }: { onAssigned?: () => void }) {
  const { branches } = useAuth();
  const [userId, setUserId] = useState("");
  const [branchId, setBranchId] = useState(branches[0]?.id ?? "");
  const [role, setRole] = useState<"branch_admin" | "staff">("staff");
  const [perms, setPerms] = useState<StaffPermissions>({
    pos: true,
    jobs: false,
    catalog: false,
  });
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  return (
    <form
      className="rounded-xl border border-nehemiah-border bg-slate-50 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);
        void ownerAssignMembership({
          userId: userId.trim(),
          branchId,
          role,
          permissions: role === "staff" ? perms : {},
        }).then((r) => {
          setSaving(false);
          if (r.error) {
            setMessage(r.error);
            return;
          }
          setMessage("Membership saved.");
          onAssigned?.();
        });
      }}
    >
      <h3 className="text-sm font-semibold">Assign branch role</h3>
      <p className="text-xs text-nehemiah-text-muted">
        Enter the user ID provided by your administrator after the account was created.
      </p>
      <div className="mt-3 grid gap-2 lg:grid-cols-4">
        <input
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm lg:col-span-2"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          placeholder="User UUID"
        />
        <select
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          value={branchId}
          onChange={(e) => setBranchId(e.target.value)}
        >
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <select
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          value={role}
          onChange={(e) => setRole(e.target.value as "branch_admin" | "staff")}
        >
          <option value="branch_admin">Branch admin</option>
          <option value="staff">Staff</option>
        </select>
      </div>

      {role === "staff" ? (
        <fieldset className="mt-3 rounded-lg border border-nehemiah-border bg-white p-3">
          <legend className="px-1 text-xs font-semibold text-nehemiah-text">Staff permissions</legend>
          <ul className="mt-1 flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={Boolean(perms.pos)}
                onChange={(e) => setPerms((p) => ({ ...p, pos: e.target.checked }))}
              />
              POS
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={Boolean(perms.jobs)}
                onChange={(e) => setPerms((p) => ({ ...p, jobs: e.target.checked }))}
              />
              Jobs
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={Boolean(perms.catalog)}
                onChange={(e) => setPerms((p) => ({ ...p, catalog: e.target.checked }))}
              />
              Catalog links (products & service recipes)
            </label>
          </ul>
        </fieldset>
      ) : (
        <p className="mt-2 text-xs text-nehemiah-text-muted">
          Branch admins can link catalog, manage expenses, and post transfers without extra
          checkboxes.
        </p>
      )}

      <button
        type="submit"
        disabled={saving || userId.trim().length < 8 || !branchId}
        className="mt-3 rounded-lg bg-nehemiah-blue px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
      >
        {saving ? "Saving…" : "Assign membership"}
      </button>
      {message ? <p className="mt-2 text-xs text-nehemiah-text-muted">{message}</p> : null}
    </form>
  );
}