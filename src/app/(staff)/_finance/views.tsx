import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireFinance } from "@/lib/auth";
import { one, readRange, todayIso } from "@/lib/dates";
import { KIND_CONFIG, PAYMENT_LABELS, isUuid, type FinanceKind } from "@/lib/finance/fields";
import {
  PAGE_SIZE,
  categoryTotals,
  getEntry,
  listCategories,
  listEntries,
  memberOptions,
} from "@/lib/finance/queries";
import { formatDate, formatMoney } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { RangeFilter } from "../_components/range-filter";
import { saveEntry } from "./actions";
import { DeleteEntryButton } from "./delete-entry-button";
import { EntryForm } from "./entry-form";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const Loading = () => <p className="text-sm text-zinc-500">Loading…</p>;

// ---------------------------------------------------------------- list ----
export function FinanceListPage({ kind, searchParams }: { kind: FinanceKind; searchParams: SearchParams }) {
  const cfg = KIND_CONFIG[kind];
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{cfg.title}</h1>
        <Link href={`${cfg.path}/new`} className="btn-primary">
          Record {cfg.singular}
        </Link>
      </div>
      <Suspense fallback={<Loading />}>
        <FinanceList kind={kind} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function FinanceList({ kind, searchParams }: { kind: FinanceKind; searchParams: SearchParams }) {
  const user = await requireFinance();
  const cfg = KIND_CONFIG[kind];
  const sp = await searchParams;
  const { from, to } = readRange(one(sp.from), one(sp.to));
  const categoryId = isUuid(one(sp.category)) ? one(sp.category) : "";
  const page = Math.max(1, Number.parseInt(one(sp.page), 10) || 1);

  const [{ currency }, categories, { entries, count }, totals] = await Promise.all([
    getSettings(),
    listCategories(kind, true),
    listEntries(kind, { from, to, categoryId, page }),
    categoryTotals(from, to),
  ]);

  const selected = categories.find((c) => c.id === categoryId);
  const total = totals
    .filter((t) => t.kind === kind && (!selected || t.category === selected.name))
    .reduce((s, t) => s + t.total, 0);
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const keep: Record<string, string> = categoryId ? { category: categoryId } : {};
  const qs = (extra: Record<string, string>) =>
    new URLSearchParams({ from, to, ...keep, ...extra }).toString();

  return (
    <>
      {one(sp.saved) && <p role="status" className="notice-ok">Saved.</p>}
      {one(sp.deleted) && <p role="status" className="notice-ok">Entry deleted.</p>}

      <RangeFilter
        basePath={cfg.path}
        from={from}
        to={to}
        keep={keep}
        extra={
          <label className="field">
            Category
            <select name="category" defaultValue={categoryId} className="input">
              <option value="">All</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}{c.is_active ? "" : " (inactive)"}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">
            {count} {count === 1 ? "entry" : "entries"}, {formatDate(from)} – {formatDate(to)}
            {selected ? `, ${selected.name}` : ""}:{" "}
          </span>
          <strong className="tabular-nums">{formatMoney(total, currency)}</strong>
        </p>
        <a href={`${cfg.path}/export?${qs({})}`} className="text-sm underline">
          Download CSV
        </a>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          Nothing recorded for this period.
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Category</th>
                <th scope="col">{kind === "income" ? "Given by" : "Paid to"}</th>
                <th scope="col">Method</th>
                <th scope="col" className="num">Amount</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id}>
                  <td>
                    <Link href={`${cfg.path}/${e.id}`} className="font-medium hover:underline">
                      {formatDate(e.date)}
                    </Link>
                  </td>
                  <td>{e.category}</td>
                  <td>{(kind === "income" ? e.member_name : e.payee) ?? "—"}</td>
                  <td>{PAYMENT_LABELS[e.payment_method]}</td>
                  <td className="num">{formatMoney(e.amount, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav className="flex items-center gap-4 text-sm" aria-label="Pagination">
          {page > 1 && <Link href={`${cfg.path}?${qs({ page: String(page - 1) })}`} className="underline">Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link href={`${cfg.path}?${qs({ page: String(page + 1) })}`} className="underline">Next</Link>}
        </nav>
      )}
      {user.role !== "admin" && (
        <p className="text-xs text-zinc-500">Only administrators can delete entries.</p>
      )}
    </>
  );
}

// ------------------------------------------------------------- new/edit ----
export function FinanceEntryPage({
  kind,
  params,
  searchParams,
}: {
  kind: FinanceKind;
  params?: Promise<{ id: string }>;
  searchParams?: SearchParams;
}) {
  const cfg = KIND_CONFIG[kind];
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Link href={cfg.path} className="text-sm underline">← All {cfg.title.toLowerCase()}</Link>
      <Suspense fallback={<Loading />}>
        <FinanceEntry kind={kind} params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function FinanceEntry({
  kind,
  params,
  searchParams,
}: {
  kind: FinanceKind;
  params?: Promise<{ id: string }>;
  searchParams?: SearchParams;
}) {
  const user = await requireFinance();
  const cfg = KIND_CONFIG[kind];
  const id = params ? (await params).id : null;
  const sp = searchParams ? await searchParams : {};

  const [entry, { currency }, categories, members] = await Promise.all([
    id && isUuid(id) ? getEntry(kind, id) : Promise.resolve(null),
    getSettings(),
    listCategories(kind, true),
    kind === "income" ? memberOptions() : Promise.resolve([]),
  ]);
  if (id && !entry) notFound();

  // Keep an inactive category / member selectable when editing old entries.
  const usable = categories.filter((c) => c.is_active || c.id === entry?.category_id);
  const memberList =
    entry?.member_id && !members.some((m) => m.id === entry.member_id)
      ? [{ id: entry.member_id, name: entry.member_name ?? "Member" }, ...members]
      : members;

  const action = saveEntry.bind(null, kind, entry?.id ?? null);
  const initial = entry
    ? {
        date: entry.date,
        amount: entry.amount.toFixed(2),
        category_id: entry.category_id,
        payment_method: entry.payment_method,
        reference: entry.reference ?? "",
        notes: entry.notes ?? "",
        member_id: entry.member_id ?? "",
        payee: entry.payee ?? "",
      }
    : { date: todayIso(), payment_method: "cash" };

  return (
    <>
      <h1 className="text-2xl font-semibold">
        {entry ? `Edit ${cfg.singular}` : `Record ${cfg.singular}`}
      </h1>
      {one(sp.added) && <p role="status" className="notice-ok">Saved. Add the next one.</p>}
      <EntryForm
        kind={kind}
        action={action}
        categories={usable}
        members={memberList}
        initial={initial}
        currency={currency}
        isNew={!entry}
      />
      {entry && user.role === "admin" && (
        <section className="mt-6 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <DeleteEntryButton kind={kind} id={entry.id} />
        </section>
      )}
    </>
  );
}
