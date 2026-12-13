"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isUuid } from "@/lib/finance/fields";
import { createClient } from "@/lib/supabase/server";

export type StaffFormResult = { error?: string; ok?: string };
const ROLES = ["admin", "treasurer", "staff"] as const;
type Role = (typeof ROLES)[number];

export async function addStaff(_prev: StaffFormResult, formData: FormData): Promise<StaffFormResult> {
  await requireAdmin();
  const email = String(formData.get("email") ?? "").trim().slice(0, 254);
  const role = String(formData.get("role")) as Role;
  const name = String(formData.get("display_name") ?? "").trim().slice(0, 80);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Enter a valid email." };
  if (!ROLES.includes(role)) return { error: "Choose a role." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_staff_by_email", {
    p_email: email,
    p_role: role,
    p_display_name: name || undefined,
  });
  if (error) {
    return {
      error:
        error.code === "P0002"
          ? "No account exists with that email yet. Create the user in Supabase (Authentication → Users → Add user) first."
          : "Could not add this person.",
    };
  }
  revalidatePath("/staff");
  return { ok: `${email} now has ${role} access.` };
}

export async function changeRole(userId: string, formData: FormData): Promise<void> {
  const me = await requireAdmin();
  const role = String(formData.get("role")) as Role;
  if (!isUuid(userId) || !ROLES.includes(role) || userId === me.id) return;
  const supabase = await createClient();
  await supabase.from("staff").update({ role }).eq("user_id", userId);
  revalidatePath("/staff");
}

export async function removeStaff(userId: string): Promise<void> {
  const me = await requireAdmin();
  if (!isUuid(userId) || userId === me.id) return;
  const supabase = await createClient();
  await supabase.from("staff").delete().eq("user_id", userId);
  revalidatePath("/staff");
}
