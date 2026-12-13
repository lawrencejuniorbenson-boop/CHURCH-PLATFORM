"use client";

import { useState, useTransition } from "react";
import { deleteMember } from "../actions";

export function DeleteMemberButton({ id, name }: { id: string; name: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        className="btn-danger self-start"
        onClick={() => {
          if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
          startTransition(async () => {
            const result = await deleteMember(id);
            if (result?.error) setError(result.error);
          });
        }}
      >
        {pending ? "Deleting…" : "Delete member"}
      </button>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
