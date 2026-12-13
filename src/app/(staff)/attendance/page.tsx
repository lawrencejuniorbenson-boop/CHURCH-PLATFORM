import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { listAttendance } from "@/lib/attendance/queries";
import { monthsAgoStartIso, one, readRange, todayIso } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { RangeFilter } from "../_components/range-filter";

export const metadata: Metadata = { title: "Attendance · Church Platform" };

export default function AttendancePage(props: PageProps<"/attendance">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Attendance</h1>
        <Link href="/attendance/new" className="btn-primary">Record attendance</Link>
      </div>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
        <AttendanceList searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function AttendanceList({ searchParams }: { searchParams: PageProps<"/attendance">["searchParams"] }) {
  const sp = await searchParams;
  const today = todayIso();
  const { from, to } = readRange(one(sp.from), one(sp.to), { from: monthsAgoStartIso(2, today), to: today });
  const rows = await listAttendance({ from, to });
  const avg = rows.length ? Math.round(rows.reduce((s, r) => s + r.total, 0) / rows.length) : 0;
  const firstTimers = rows.reduce((s, r) => s + r.first_timers, 0);

  return (
    <>
      {one(sp.saved) && <p role="status" className="notice-ok">Saved.</p>}
      {one(sp.deleted) && <p role="status" className="notice-ok">Record deleted.</p>}
      <RangeFilter basePath="/attendance" from={from} to={to} />
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        {rows.length} {rows.length === 1 ? "gathering" : "gatherings"} · average attendance{" "}
        <strong className="text-zinc-900 dark:text-zinc-100">{avg}</strong> · first-timers{" "}
        <strong className="text-zinc-900 dark:text-zinc-100">{firstTimers}</strong>
      </p>
      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          No attendance recorded for this period.
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Service</th>
                <th scope="col" className="num">Men</th>
                <th scope="col" className="num">Women</th>
                <th scope="col" className="num">Children</th>
                <th scope="col" className="num">First-timers</th>
                <th scope="col" className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link href={`/attendance/${r.id}`} className="font-medium hover:underline">{formatDate(r.held_on)}</Link>
                  </td>
                  <td>{r.service_name}</td>
                  <td className="num">{r.men}</td>
                  <td className="num">{r.women}</td>
                  <td className="num">{r.children}</td>
                  <td className="num">{r.first_timers}</td>
                  <td className="num font-semibold">{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
