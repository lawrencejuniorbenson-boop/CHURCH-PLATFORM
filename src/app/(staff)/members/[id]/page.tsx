import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { canManageFinance, requireStaff } from "@/lib/auth";
import { memberGiving } from "@/lib/finance/queries";
import { PAYMENT_LABELS } from "@/lib/finance/fields";
import { formatDate, formatMoney } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { todayIso } from "@/lib/dates";
import { getMember } from "@/lib/members/queries";
import { updateMember } from "../actions";
import { MemberForm } from "../member-form";
import { DeleteMemberButton } from "./delete-button";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default function MemberPage(props: Props) {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Link href="/members" className="text-sm underline">
        ← All members
      </Link>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
        <MemberDetail {...props} />
      </Suspense>
    </div>
  );
}

async function MemberDetail({ params, searchParams }: Props) {
  const [{ id }, sp, user] = await Promise.all([params, searchParams, requireStaff()]);
  const member = await getMember(id);
  if (!member) notFound();

  const name = `${member.first_name} ${member.last_name}`;
  const update = updateMember.bind(null, member.id);

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold">{name}</h1>
        <p className="text-xs text-zinc-500">
          Last updated {new Date(member.updated_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
        </p>
      </div>
      {sp.saved && (
        <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
          Saved.
        </p>
      )}
      <MemberForm
        action={update}
        initial={member}
        submitLabel="Save changes"
        cancelHref="/members"
      />
      {canManageFinance(user) && (
        <Suspense fallback={<p className="text-sm text-zinc-500">Loading giving…</p>}>
          <Giving memberId={member.id} year={Number(String(sp.year ?? "")) || Number(todayIso().slice(0, 4))} />
        </Suspense>
      )}
      {user.role === "admin" && (
        <section className="mt-6 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <h2 className="mb-2 text-sm font-semibold">Danger zone</h2>
          <DeleteMemberButton id={member.id} name={name} />
        </section>
      )}
    </>
  );
}

async function Giving({ memberId, year }: { memberId: string; year: number }) {
  const [{ rows, total }, { currency }] = await Promise.all([memberGiving(memberId, year), getSettings()]);
  return (
    <section className="mt-6 flex flex-col gap-3 border-t border-zinc-200 pt-6 dark:border-zinc-800">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">Giving in {year}</h2>
        <div className="flex gap-3 text-sm">
          <Link href={`?year=${year - 1}`} className="underline">{year - 1}</Link>
          <Link href={`?year=${year + 1}`} className="underline">{year + 1}</Link>
        </div>
      </div>
      <p className="text-sm">
        Total: <strong className="tabular-nums">{formatMoney(total, currency)}</strong> in {rows.length}{" "}
        {rows.length === 1 ? "gift" : "gifts"}
      </p>
      {rows.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Category</th>
                <th scope="col">Method</th>
                <th scope="col" className="num">Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><Link href={`/income/${r.id}`} className="hover:underline">{formatDate(r.date)}</Link></td>
                  <td>{r.category}</td>
                  <td>{PAYMENT_LABELS[r.method]}</td>
                  <td className="num">{formatMoney(r.amount, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
