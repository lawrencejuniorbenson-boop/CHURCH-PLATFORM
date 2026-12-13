import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { recentAttendance } from "@/lib/attendance/queries";
import { canManageFinance, requireStaff } from "@/lib/auth";
import { monthsAgoStartIso, one, startOfMonthIso, startOfYearIso, todayIso } from "@/lib/dates";
import { monthlyTotals } from "@/lib/finance/queries";
import { formatDate, formatMoney } from "@/lib/format";
import { STATUS_LABELS, MEMBERSHIP_STATUSES } from "@/lib/members/fields";
import { getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";
import { IncomeExpenseChart } from "../_components/income-expense-chart";

export const metadata: Metadata = { title: "Dashboard · Church Platform" };

export default function DashboardPage(props: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Loading dashboard…</p>}>
      <Dashboard searchParams={props.searchParams} />
    </Suspense>
  );
}

function Stat({ label, value, hint, href }: { label: string; value: string; hint?: string; href?: string }) {
  const body = (
    <>
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </>
  );
  return href ? (
    <Link href={href} className="card block hover:border-zinc-400 dark:hover:border-zinc-600">{body}</Link>
  ) : (
    <div className="card">{body}</div>
  );
}

async function memberCounts() {
  const supabase = await createClient();
  const results = await Promise.all(
    MEMBERSHIP_STATUSES.map((s) =>
      supabase.from("members").select("id", { count: "exact", head: true }).eq("status", s),
    ),
  );
  return Object.fromEntries(MEMBERSHIP_STATUSES.map((s, i) => [s, results[i].count ?? 0])) as Record<
    (typeof MEMBERSHIP_STATUSES)[number],
    number
  >;
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/dashboard">["searchParams"] }) {
  const [user, sp] = await Promise.all([requireStaff(), searchParams]);
  const finance = canManageFinance(user);
  const today = todayIso();

  const [settings, counts, attendance, months, ytd] = await Promise.all([
    getSettings(),
    memberCounts(),
    recentAttendance(4),
    finance ? monthlyTotals(monthsAgoStartIso(5, today), today) : Promise.resolve(null),
    finance ? monthlyTotals(startOfYearIso(today), today) : Promise.resolve(null),
  ]);
  const totalPeople = Object.values(counts).reduce((a, b) => a + b, 0);
  const thisMonth = months?.find((m) => m.month === startOfMonthIso(today));
  const ytdIncome = ytd?.reduce((s, m) => s + m.income, 0) ?? 0;
  const ytdExpense = ytd?.reduce((s, m) => s + m.expense, 0) ?? 0;
  const lastService = attendance[0];
  const avgAttendance = attendance.length
    ? Math.round(attendance.reduce((s, a) => s + a.total, 0) / attendance.length)
    : 0;
  const money = (n: number) => formatMoney(n, settings.currency);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">{settings.churchName}</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Welcome, {user.displayName}.</p>
      </div>
      {one(sp.denied) && (
        <p role="status" className="notice-warn">
          {one(sp.denied) === "finance"
            ? "Finance records are only available to treasurers and administrators."
            : "That page is only available to administrators."}
        </p>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">People</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Everyone" value={String(totalPeople)} href="/members" />
          <Stat label={STATUS_LABELS.member} value={String(counts.member)} href="/members?status=member" />
          <Stat label={STATUS_LABELS.regular_attender} value={String(counts.regular_attender)} href="/members?status=regular_attender" />
          <Stat label={STATUS_LABELS.visitor} value={String(counts.visitor)} href="/members?status=visitor" />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Attendance</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat
            label="Last gathering"
            value={lastService ? String(lastService.total) : "—"}
            hint={lastService ? `${lastService.service_name}, ${formatDate(lastService.held_on)}` : "Nothing recorded yet"}
            href="/attendance"
          />
          <Stat label="Average (last 4)" value={attendance.length ? String(avgAttendance) : "—"} href="/attendance" />
          <Stat
            label="First-timers (last 4)"
            value={String(attendance.reduce((s, a) => s + a.first_timers, 0))}
            href="/attendance"
          />
        </div>
      </section>

      {finance && months && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold">Finances</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Income this month" value={money(thisMonth?.income ?? 0)} href="/income" />
            <Stat label="Expenses this month" value={money(thisMonth?.expense ?? 0)} href="/expenses" />
            <Stat label="Net this month" value={money((thisMonth?.income ?? 0) - (thisMonth?.expense ?? 0))} href="/reports" />
            <Stat label="Net this year" value={money(ytdIncome - ytdExpense)} hint={`${money(ytdIncome)} in, ${money(ytdExpense)} out`} href="/reports" />
          </div>
          <div className="card">
            <p className="mb-3 text-sm font-medium">Last 6 months</p>
            <IncomeExpenseChart data={months} currency={settings.currency} />
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/income/new" className="btn-secondary">Record income</Link>
            <Link href="/expenses/new" className="btn-secondary">Record expense</Link>
            <Link href="/reports" className="btn-secondary">Full report</Link>
          </div>
        </section>
      )}
    </div>
  );
}
