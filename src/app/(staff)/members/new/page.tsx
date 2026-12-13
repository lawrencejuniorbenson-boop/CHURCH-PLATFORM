import type { Metadata } from "next";
import { createMember } from "../actions";
import { MemberForm } from "../member-form";

export const metadata: Metadata = { title: "Add member · Church Platform" };

export default function NewMemberPage() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">Add member</h1>
      <MemberForm action={createMember} submitLabel="Add member" cancelHref="/members" />
    </div>
  );
}
