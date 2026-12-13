"use client";

import { useState, useTransition } from "react";
import type { FinanceKind } from "@/lib/finance/fields";
import { deleteEntry } from "./actions";

export function DeleteEntryButton({ kind, id }: { kind: FinanceKind; id: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        className="btn-danger self-start"
        onClick={() => {
          if (!window.confirm("Delete this entry? This cannot be undone.")) return;
          startTransition(async () => {
            const r = await deleteEntry(kind, id);
            if (r?.error) setError(r.error);
          });
        }}
      >
        {pending ? "Deleting…" : "Delete entry"}
      </button>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
