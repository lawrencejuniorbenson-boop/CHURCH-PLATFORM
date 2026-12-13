"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  MEMBERSHIP_STATUSES,
  STATUS_LABELS,
  type MemberFormState,
  type MemberInput,
} from "@/lib/members/fields";

type Props = {
  action: (prev: MemberFormState, formData: FormData) => Promise<MemberFormState>;
  initial?: Partial<Record<keyof MemberInput, string | null>>;
  submitLabel: string;
  cancelHref: string;
};

export function MemberForm({ action, initial = {}, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const value = (key: keyof MemberInput) =>
    state.values?.[key] ?? initial[key] ?? "";
  const fieldError = (key: keyof MemberInput) => state.fieldErrors?.[key];

  return (
    // The key resets uncontrolled inputs to the values the server sent back.
    <form
      key={JSON.stringify(state.values ?? {})}
      action={formAction}
      className="flex flex-col gap-5"
      noValidate
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="first_name" label="First name *" required autoComplete="off"  defaultValue={value("first_name")} error={fieldError("first_name")} />
        <Field name="last_name" label="Last name *" required autoComplete="off"  defaultValue={value("last_name")} error={fieldError("last_name")} />
        <Field name="email" label="Email" type="email" autoComplete="off"  defaultValue={value("email")} error={fieldError("email")} />
        <Field name="phone" label="Phone" type="tel" autoComplete="off"  defaultValue={value("phone")} error={fieldError("phone")} />
      </div>

      <Field name="address" label="Address" autoComplete="off"  defaultValue={value("address")} error={fieldError("address")} />

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Status
          <select
            name="status"
            defaultValue={value("status") || "visitor"}
            className="input"
          >
            {MEMBERSHIP_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          {fieldError("status") && (
            <span className="text-xs font-normal text-red-600">
              {fieldError("status")}
            </span>
          )}
        </label>
        <Field name="date_of_birth" label="Date of birth" type="date"  defaultValue={value("date_of_birth")} error={fieldError("date_of_birth")} />
        <Field name="joined_on" label="Joined on" type="date"  defaultValue={value("joined_on")} error={fieldError("joined_on")} />
      </div>

      <label className="flex flex-col gap-1 text-sm font-medium">
        Notes
        <textarea
          name="notes"
          rows={4}
          defaultValue={value("notes")}
          className="input"
        />
      </label>

      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : submitLabel}
        </button>
        <Link href={cancelHref} className="btn-secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}

function Field({
  name,
  label,
  type = "text",
  required,
  autoComplete,
  defaultValue,
  error,
}: {
  name: keyof MemberInput;
  label: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  defaultValue: string;
  error?: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      <input
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        className="input"
      />
      {error && <span className="text-xs font-normal text-red-600">{error}</span>}
    </label>
  );
}
