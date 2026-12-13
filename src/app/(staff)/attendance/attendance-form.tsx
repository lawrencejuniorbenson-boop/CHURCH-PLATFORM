"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { COUNT_FIELDS, type AttendanceFormState, type AttendanceInput } from "@/lib/attendance/fields";
import { deleteAttendance } from "./actions";

type Values = Partial<Record<keyof AttendanceInput, string>>;

export function AttendanceForm({
  action,
  initial,
  isNew,
}: {
  action: (prev: AttendanceFormState, fd: FormData) => Promise<AttendanceFormState>;
  initial: Values;
  isNew: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const v = (k: keyof AttendanceInput) => state.values?.[k] ?? initial[k] ?? "";
  const err = (k: keyof AttendanceInput) => state.fieldErrors?.[k];
  return (
    <form key={JSON.stringify(state.values ?? {})} action={formAction} className="flex flex-col gap-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">
          Date *
          <input type="date" name="held_on" defaultValue={v("held_on")} className="input" />
          {err("held_on") && <span className="field-error">{err("held_on")}</span>}
        </label>
        <label className="field">
          Service or meeting *
          <input name="service_name" defaultValue={v("service_name")} className="input" list="service-names" maxLength={120} />
          <datalist id="service-names">
            <option value="Sunday Service" />
            <option value="Midweek Service" />
            <option value="Prayer Meeting" />
            <option value="Bible Study" />
            <option value="Youth Service" />
          </datalist>
          {err("service_name") && <span className="field-error">{err("service_name")}</span>}
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        {COUNT_FIELDS.map(([k, label]) => (
          <label key={k} className="field">
            {label}
            <input name={k} inputMode="numeric" defaultValue={v(k) || "0"} className="input" />
            {err(k) && <span className="field-error">{err(k)}</span>}
          </label>
        ))}
      </div>
      <label className="field">
        Notes
        <textarea name="notes" rows={3} defaultValue={v("notes")} className="input" maxLength={2000} />
      </label>
      {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
      <div className="flex gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : isNew ? "Save attendance" : "Save changes"}
        </button>
        <Link href="/attendance" className="btn-secondary">Cancel</Link>
      </div>
    </form>
  );
}

export function DeleteAttendanceButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        className="btn-danger self-start"
        onClick={() => {
          if (!window.confirm("Delete this attendance record?")) return;
          startTransition(async () => {
            const r = await deleteAttendance(id);
            if (r?.error) setError(r.error);
          });
        }}
      >
        {pending ? "Deleting…" : "Delete record"}
      </button>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
