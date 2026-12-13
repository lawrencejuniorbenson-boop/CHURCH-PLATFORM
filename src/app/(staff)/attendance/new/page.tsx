import Link from "next/link";
import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { todayIso } from "@/lib/dates";
import { saveAttendance } from "../actions";
import { AttendanceForm } from "../attendance-form";

export default function NewAttendancePage() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Link href="/attendance" className="text-sm underline">← Attendance</Link>
      <h1 className="text-2xl font-semibold">Record attendance</h1>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
        <NewForm />
      </Suspense>
    </div>
  );
}

async function NewForm() {
  await requireStaff();
  return (
    <AttendanceForm
      action={saveAttendance.bind(null, null)}
      initial={{ held_on: todayIso(), service_name: "Sunday Service" }}
      isNew
    />
  );
}
