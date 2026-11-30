import { useCanManageCatalog } from "@/hooks/useCanManageCatalog";
import { Phase1Loading } from "@/components/phase1/Phase1States";
import { ServiceRecipeEditor } from "@/components/phase2/ServiceRecipeEditor";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { useEffect, useState } from "react";

type ServiceOpt = { id: string; name: string };

export function ServiceConsumablesForm({ onSaved }: { onSaved?: () => void }) {
  const [services, setServices] = useState<ServiceOpt[]>([]);
  const [serviceId, setServiceId] = useState("");
  const [loading, setLoading] = useState(true);
  const canManage = useCanManageCatalog();

  useEffect(() => {
    const supabase = getRelationalSupabase();
    void supabase
      .from("services")
      .select("id, name")
      .eq("is_active", true)
      .order("name")
      .then(({ data, error }) => {
        if (!error) {
          setServices((data ?? []).map((r) => ({ id: r.id, name: r.name })));
        }
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <Phase1Loading variant="inline" label="Loading catalog" />;
  }

  if (!canManage) {
    return (
      <p className="rounded-xl border border-nehemiah-border bg-slate-50 p-4 text-sm text-nehemiah-text-muted">
        You can view stock under Inventory. To edit recipes, use the Services page or ask for{" "}
        <strong>catalog</strong> permission.
      </p>
    );
  }

  const selectedName = services.find((s) => s.id === serviceId)?.name;

  return (
    <div className="rounded-xl border border-nehemiah-border bg-white p-4 shadow-sm">
      <h3 className="text-sm font-semibold text-nehemiah-text">Service material recipes</h3>
      <label className="mt-3 block text-sm">
        <span className="font-medium">Service</span>
        <select
          className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2"
          value={serviceId}
          onChange={(e) => setServiceId(e.target.value)}
        >
          <option value="">Select service…</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      {serviceId ? (
        <div className="mt-4 border-t border-nehemiah-border pt-4">
          <ServiceRecipeEditor
            serviceId={serviceId}
            serviceName={selectedName}
            onSaved={onSaved}
          />
        </div>
      ) : null}
    </div>
  );
}