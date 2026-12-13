"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { parseMemberForm, type MemberFormState } from "@/lib/members/fields";
import { createClient } from "@/lib/supabase/server";

// Every action re-checks the signed-in user. The database's Row Level
// Security checks again, so a forged request still can't get through.

export async function createMember(
  _prev: MemberFormState,
  formData: FormData,
): Promise<MemberFormState> {
  await requireStaff();
  const parsed = parseMemberForm(formData);
  if (!parsed.ok) return parsed.state;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("members")
    .insert(parsed.input)
    .select("id")
    .single();

  if (error || !data) {
    return {
      error: "Could not save the member. Please try again.",
      values: Object.fromEntries(
        Object.entries(parsed.input).map(([k, v]) => [k, v ?? ""]),
      ),
    };
  }

  revalidatePath("/members");
  redirect(`/members/${data.id}?saved=1`);
}

export async function updateMember(
  id: string,
  _prev: MemberFormState,
  formData: FormData,
): Promise<MemberFormState> {
  await requireStaff();
  const parsed = parseMemberForm(formData);
  if (!parsed.ok) return parsed.state;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("members")
    .update(parsed.input)
    .eq("id", id)
    .select("id");

  // RLS makes a blocked update return zero rows rather than an error.
  if (error || !data || data.length === 0) {
    return { error: "Could not save changes. Please try again." };
  }

  revalidatePath("/members");
  revalidatePath(`/members/${id}`);
  redirect(`/members/${id}?saved=1`);
}

export async function deleteMember(id: string): Promise<{ error?: string }> {
  const user = await requireStaff();
  if (user.role !== "admin") {
    return { error: "Only administrators can delete members." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("members")
    .delete()
    .eq("id", id)
    .select("id");

  if (error || !data || data.length === 0) {
    return { error: "Could not delete this member." };
  }

  revalidatePath("/members");
  redirect("/members?deleted=1");
}
