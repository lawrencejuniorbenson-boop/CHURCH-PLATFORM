import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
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
      {user.role === "admin" && (
        <section className="mt-6 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <h2 className="mb-2 text-sm font-semibold">Danger zone</h2>
          <DeleteMemberButton id={member.id} name={name} />
        </section>
      )}
    </>
  );
}
