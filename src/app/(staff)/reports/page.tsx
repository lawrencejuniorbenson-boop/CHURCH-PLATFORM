import type { Metadata } from "next";
import { Suspense } from "react";
import { requireFinance } from "@/lib/auth";
import { one, readRange, startOfYearIso, todayIso } from "@/lib/dates";
import { categoryTotals, monthlyTotals, type CategoryTotal } from "@/lib/finance/queries";
import { formatDate, formatMoney, formatMonth } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { IncomeExpenseChart } from "../_components/income-expense-chart";
import { RangeFilter } from "../_components/range-filter";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Financial report · Church Platform" };

export default function ReportsPage(props: PageProps<"/reports">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Financial report</h1>
        <PrintButton />
      </div>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading report…</p>}>
        <Report searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Report({ searchParams }: { searchParams: PageProps<"/reports">["searchParams"] }) {
  await requireFinance();
  const sp = await searchParams;
  const today = todayIso();
  const { from, to } = readRange(one(sp.from), one(sp.to), { from: startOfYearIso(today), to: today });
  const [settings, months, categories] = await Promise.all([
    getSettings(),
    monthlyTotals(from, to),
    categoryTotals(from, to),
  ]);
  const money = (n: number) => formatMoney(n, settings.currency);
  const income = categories.filter((c) => c.kind === "income");
  const expense = categories.filter((c) => c.kind === "expense");
  const totalIn = income.reduce((s, c) => s + c.total, 0);
  const totalOut = expense.reduce((s, c) => s + c.total, 0);

  return (
    <>
      <div className="print:hidden">
        <RangeFilter basePath="/reports" from={from} to={to} />
      </div>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        {settings.churchName} · {formatDate(from)} – {formatDate(to)}
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="card"><p className="text-xs uppercase text-zinc-500">Total income</p><p className="text-2xl font-semibold tabular-nums">{money(totalIn)}</p></div>
        <div className="card"><p className="text-xs uppercase text-zinc-500">Total expenses</p><p className="text-2xl font-semibold tabular-nums">{money(totalOut)}</p></div>
        <div className="card">
          <p className="text-xs uppercase text-zinc-500">{totalIn - totalOut >= 0 ? "Surplus" : "Deficit"}</p>
          <p className="text-2xl font-semibold tabular-nums">{money(totalIn - totalOut)}</p>
        </div>
      </div>
      {months.length > 1 && months.length <= 24 && (
        <div className="card">
          <IncomeExpenseChart data={months} currency={settings.currency} />
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <CategoryTable title="Income by category" rows={income} total={totalIn} currency={settings.currency} />
        <CategoryTable title="Expenses by category" rows={expense} total={totalOut} currency={settings.currency} />
      </div>
      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold">By month</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col" className="num">Income</th>
                <th scope="col" className="num">Expenses</th>
                <th scope="col" className="num">Net</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.month}>
                  <td>{formatMonth(m.month)}</td>
                  <td className="num">{money(m.income)}</td>
                  <td className="num">{money(m.expense)}</td>
                  <td className="num">{money(m.income - m.expense)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function CategoryTable({ title, rows, total, currency }: { title: string; rows: CategoryTotal[]; total: number; currency: string }) {
  const money = (n: number) => formatMoney(n, currency);
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Category</th>
              <th scope="col" className="num">Entries</th>
              <th scope="col" className="num">Amount</th>
              <th scope="col" className="num">Share</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={4} className="text-zinc-500">None</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.category}>
                <td>{r.category}</td>
                <td className="num">{r.entries}</td>
                <td className="num">{money(r.total)}</td>
                <td className="num">{total ? `${Math.round((r.total / total) * 100)}%` : "—"}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td>Total</td>
              <td className="num">{rows.reduce((s, r) => s + r.entries, 0)}</td>
              <td className="num">{money(total)}</td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
