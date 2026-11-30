import { useState } from "react";
import { completeStockTransfer } from "@/lib/data/phase2/goLiveWrites";

export function CompleteTransferForm({ onComplete }: { onComplete?: () => void }) {
  const [ref, setRef] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  return (
    <form
      className="mt-4 rounded-xl border border-nehemiah-border bg-slate-50 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);
        void completeStockTransfer(ref.trim()).then((r) => {
          setSaving(false);
          if (r.error) {
            setMessage(r.error);
            return;
          }
          setRef("");
          setMessage("Transfer marked received.");
          onComplete?.();
        });
      }}
    >
      <h3 className="text-sm font-semibold">Receive transfer</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          className="min-w-[12rem] flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
          value={ref}
          onChange={(e) => setRef(e.target.value)}
          placeholder="Transfer ref code"
        />
        <button
          type="submit"
          disabled={saving || ref.trim().length < 3}
          className="rounded-lg bg-nehemiah-blue px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? "Saving…" : "Confirm receive"}
        </button>
      </div>
      {message ? <p className="mt-2 text-xs text-nehemiah-text-muted">{message}</p> : null}
    </form>
  );
}