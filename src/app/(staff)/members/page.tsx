import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MEMBERSHIP_STATUSES, STATUS_LABELS } from "@/lib/members/fields";
import { listMembers } from "@/lib/members/queries";

export const metadata: Metadata = { title: "Members · Church Platform" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function one(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

export default function MembersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Members</h1>
        <Link href="/members/new" className="btn-primary">
          Add member
        </Link>
      </div>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading members…</p>}>
        <MembersDirectory searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MembersDirectory({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = one(params.q);
  const status = MEMBERSHIP_STATUSES.find((s) => s === one(params.status)) ?? "";
  const page = Math.max(1, Number.parseInt(one(params.page), 10) || 1);

  const { members, total, pageSize } = await listMembers({ search: q, status, page });
  const pages = Math.max(1, Math.ceil(total / pageSize));

  const pageHref = (p: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (status) sp.set("status", status);
    if (p > 1) sp.set("page", String(p));
    const s = sp.toString();
    return s ? `/members?${s}` : "/members";
  };

  return (
    <>
      {one(params.deleted) && (
        <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
          Member deleted.
        </p>
      )}

      <form method="get" className="flex flex-wrap items-end gap-3" role="search">
        <label className="flex flex-1 flex-col gap-1 text-sm font-medium">
          Search
          <input
            name="q"
            defaultValue={q}
            placeholder="Name, email or phone"
            className="input"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Status
          <select name="status" defaultValue={status} className="input">
            <option value="">All</option>
            {MEMBERSHIP_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn-secondary">
          Search
        </button>
        {(q || status) && (
          <Link href="/members" className="text-sm underline">
            Clear
          </Link>
        )}
      </form>

      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        {total === 1 ? "1 person" : `${total} people`}
      </p>

      {members.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          {q || status ? "No one matches that search." : "No members yet. Add the first one."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">Name</th>
                <th scope="col" className="px-4 py-2 font-medium">Email</th>
                <th scope="col" className="px-4 py-2 font-medium">Phone</th>
                <th scope="col" className="px-4 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-t border-zinc-200 dark:border-zinc-800">
                  <td className="px-4 py-2">
                    <Link href={`/members/${m.id}`} className="font-medium hover:underline">
                      {m.last_name}, {m.first_name}
                    </Link>
                  </td>
                  <td className="px-4 py-2">{m.email ?? "—"}</td>
                  <td className="px-4 py-2">{m.phone ?? "—"}</td>
                  <td className="px-4 py-2">{STATUS_LABELS[m.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav className="flex items-center gap-4 text-sm" aria-label="Pagination">
          {page > 1 && <Link href={pageHref(page - 1)} className="underline">Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link href={pageHref(page + 1)} className="underline">Next</Link>}
        </nav>
      )}
    </>
  );
}
