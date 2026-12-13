import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAttendance } from "@/lib/attendance/queries";
import { requireStaff } from "@/lib/auth";
import { isUuid } from "@/lib/finance/fields";
import { saveAttendance } from "../actions";
import { AttendanceForm, DeleteAttendanceButton } from "../attendance-form";

export default function EditAttendancePage(props: PageProps<"/attendance/[id]">) {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Link href="/attendance" className="text-sm underline">← Attendance</Link>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
        <EditForm params={props.params} />
      </Suspense>
    </div>
  );
}

async function EditForm({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, user] = await Promise.all([params, requireStaff()]);
  const rec = isUuid(id) ? await getAttendance(id) : null;
  if (!rec) notFound();
  const initial = Object.fromEntries(
    Object.entries(rec).map(([k, v]) => [k, v === null ? "" : String(v)]),
  );
  return (
    <>
      <h1 className="text-2xl font-semibold">Edit attendance</h1>
      <AttendanceForm action={saveAttendance.bind(null, rec.id)} initial={initial} isNew={false} />
      {user.role === "admin" && (
        <section className="mt-6 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <DeleteAttendanceButton id={rec.id} />
        </section>
      )}
    </>
  );
}
