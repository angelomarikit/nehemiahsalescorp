import { useBranch } from "@/app/context/BranchContext";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { completeJobOrder, createJobOrder } from "@/lib/data/phase2/inventoryConsumption";
import { useCallback, useEffect, useState } from "react";

type JobRow = {
  id: string;
  job_number: string;
  customer_name: string | null;
  production_status: string;
  payment_status: string;
  due_date: string | null;
  service_qty: number;
  materials_consumed_at: string | null;
  services: { name: string } | null;
};

type ServiceOpt = { id: string; name: string };

export function JobOrdersPanel({ onChanged }: { onChanged?: () => void }) {
  const { activeBranchId } = useBranch();
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [services, setServices] = useState<ServiceOpt[]>([]);
  const [serviceId, setServiceId] = useState("");
  const [customer, setCustomer] = useState("");
  const [qty, setQty] = useState("1");
  const [dueDate, setDueDate] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const reload = useCallback(() => {
    if (!activeBranchId) return;
    const supabase = getRelationalSupabase();
    void supabase
      .from("job_orders")
      .select(
        "id, job_number, customer_name, production_status, payment_status, due_date, service_qty, materials_consumed_at, services(name)",
      )
      .eq("branch_id", activeBranchId)
      .order("created_at", { ascending: false })
      .limit(40)
      .then(({ data, error }) => {
        if (error) {
          setMessage(error.message);
          return;
        }
        setJobs((data ?? []) as unknown as JobRow[]);
      });
  }, [activeBranchId]);

  useEffect(() => {
    const supabase = getRelationalSupabase();
    void supabase
      .from("services")
      .select("id, name")
      .eq("is_active", true)
      .order("name")
      .then(({ data }) => setServices((data ?? []).map((r) => ({ id: r.id, name: r.name }))));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  if (!activeBranchId) {
    return (
      <p className="text-sm text-amber-900">
        Select an operational branch before creating or completing job orders.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <form
        className="rounded-xl border border-nehemiah-border bg-white p-4 shadow-sm"
        onSubmit={(e) => {
          e.preventDefault();
          if (!serviceId) return;
          setCreating(true);
          setMessage(null);
          void createJobOrder({
            branchId: activeBranchId,
            serviceId,
            customerName: customer.trim() || undefined,
            serviceQty: Number(qty) || 1,
            dueDate: dueDate || undefined,
          }).then((r) => {
            setCreating(false);
            if (r.error) {
              setMessage(r.error);
              return;
            }
            setCustomer("");
            setQty("1");
            setDueDate("");
            setMessage(`Job created. Complete production to deduct materials.`);
            reload();
            onChanged?.();
          });
        }}
      >
        <h3 className="text-sm font-semibold text-nehemiah-text">New job order</h3>
        <p className="mt-1 text-xs text-nehemiah-text-muted">
          Materials deduct when you mark production <strong>complete</strong> (not at create).
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm sm:col-span-2">
            <span className="font-medium">Service</span>
            <select
              className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2"
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              required
            >
              <option value="">Select service…</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="font-medium">Customer</span>
            <input
              className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2"
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              placeholder="Optional"
            />
          </label>
          <label className="text-sm">
            <span className="font-medium">Units</span>
            <input
              type="number"
              min={1}
              step="1"
              className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
          </label>
          <label className="text-sm">
            <span className="font-medium">Due date</span>
            <input
              type="date"
              className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={creating || !serviceId}
          className="mt-3 rounded-lg bg-nehemiah-navy px-4 py-2 text-sm font-semibold text-white hover:bg-nehemiah-charcoal disabled:opacity-50"
        >
          {creating ? "Creating…" : "Create job"}
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-nehemiah-border bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-nehemiah-text-muted">
            <tr>
              <th className="px-3 py-2">Job</th>
              <th className="px-3 py-2">Service</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Stock</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {jobs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-nehemiah-text-muted">
                  No job orders for this branch.
                </td>
              </tr>
            ) : (
              jobs.map((j) => {
                const open =
                  j.production_status !== "completed" && j.production_status !== "cancelled";
                return (
                  <tr key={j.id} className="border-t border-slate-100">
                    <td className="px-3 py-2">
                      <span className="font-medium">{j.job_number}</span>
                      {j.customer_name ? (
                        <span className="block text-xs text-nehemiah-text-muted">{j.customer_name}</span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2">
                      {j.services?.name ?? "—"} × {j.service_qty}
                    </td>
                    <td className="px-3 py-2 capitalize">{j.production_status.replace(/_/g, " ")}</td>
                    <td className="px-3 py-2 text-xs">
                      {j.materials_consumed_at ? "Materials deducted" : open ? "On complete" : "—"}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {open ? (
                        <button
                          type="button"
                          disabled={busyId === j.id}
                          className="rounded-lg bg-nehemiah-gold px-3 py-1.5 text-xs font-semibold text-nehemiah-navy hover:bg-nehemiah-gold-dim disabled:opacity-50"
                          onClick={() => {
                            setBusyId(j.id);
                            setMessage(null);
                            void completeJobOrder(j.id).then((r) => {
                              setBusyId(null);
                              if (r.error) {
                                setMessage(r.error);
                                return;
                              }
                              setMessage(`Job ${j.job_number} completed — inventory updated.`);
                              reload();
                              onChanged?.();
                            });
                          }}
                        >
                          {busyId === j.id ? "…" : "Complete & deduct stock"}
                        </button>
                      ) : null}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {message ? (
        <p className="text-sm text-nehemiah-text-muted" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}