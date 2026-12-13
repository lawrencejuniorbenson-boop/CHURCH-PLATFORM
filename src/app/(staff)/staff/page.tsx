import type { Metadata } from "next";
import { Suspense } from "react";
import { ROLE_LABELS, requireAdmin, type StaffRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { changeRole, removeStaff } from "./actions";
import { AddStaffForm } from "./forms";

export const metadata: Metadata = { title: "Staff · Church Platform" };

export default function StaffPage() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Staff access</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Staff manage members and attendance. Treasurers also handle income, expenses and
          reports. Admins can do everything, including deleting records and managing staff.
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
        <StaffList />
      </Suspense>
    </div>
  );
}

async function StaffList() {
  const me = await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_staff");
  if (error) throw new Error(`Could not load staff: ${error.message}`);

  return (
    <>
      <section className="card flex flex-col gap-3">
        <h2 className="font-semibold">Give someone access</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          They need an account first: create it in Supabase under Authentication → Users → Add user.
        </p>
        <AddStaffForm />
      </section>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Email</th>
              <th scope="col">Last sign-in</th>
              <th scope="col">Role</th>
              <th scope="col"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((s) => {
              const self = s.user_id === me.id;
              return (
                <tr key={s.user_id}>
                  <td>{s.display_name ?? "—"}{self && <span className="ml-1 text-xs text-zinc-500">(you)</span>}</td>
                  <td>{s.email}</td>
                  <td>{s.last_sign_in_at ? formatDate(s.last_sign_in_at) : "Never"}</td>
                  <td>
                    {self ? (
                      ROLE_LABELS[s.role as StaffRole]
                    ) : (
                      <form action={changeRole.bind(null, s.user_id)} className="flex gap-2">
                        <select name="role" defaultValue={s.role} className="input py-1 text-sm" aria-label={`Role for ${s.email}`}>
                          <option value="staff">Staff</option>
                          <option value="treasurer">Treasurer</option>
                          <option value="admin">Admin</option>
                        </select>
                        <button type="submit" className="text-xs underline">Update</button>
                      </form>
                    )}
                  </td>
                  <td className="text-right">
                    {!self && (
                      <form action={removeStaff.bind(null, s.user_id)}>
                        <button type="submit" className="text-xs text-red-600 underline">Remove access</button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
