"use client";

import { useActionState } from "react";
import { addStaff, type StaffFormResult } from "./actions";

export function AddStaffForm() {
  const [state, action, pending] = useActionState<StaffFormResult, FormData>(addStaff, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="field sm:col-span-2">
          Email of their account
          <input name="email" type="email" required className="input" />
        </label>
        <label className="field">
          Name shown
          <input name="display_name" className="input" maxLength={80} />
        </label>
        <label className="field">
          Role
          <select name="role" defaultValue="staff" className="input">
            <option value="staff">Staff</option>
            <option value="treasurer">Treasurer</option>
            <option value="admin">Admin</option>
          </select>
        </label>
      </div>
      {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm text-green-700 dark:text-green-400">{state.ok}</p>}
      <button type="submit" disabled={pending} className="btn-primary self-start">
        {pending ? "Adding…" : "Give access"}
      </button>
    </form>
  );
}
