"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { parseAttendanceForm, type AttendanceFormState } from "@/lib/attendance/fields";
import { isUuid } from "@/lib/finance/fields";
import { createClient } from "@/lib/supabase/server";

export async function saveAttendance(
  id: string | null,
  _prev: AttendanceFormState,
  formData: FormData,
): Promise<AttendanceFormState> {
  await requireStaff();
  if (id !== null && !isUuid(id)) return { error: "Unknown record." };
  const parsed = parseAttendanceForm(formData);
  if (!parsed.ok) return parsed.state;

  const supabase = await createClient();
  const result =
    id === null
      ? await supabase.from("attendance").insert(parsed.input).select("id")
      : await supabase.from("attendance").update(parsed.input).eq("id", id).select("id");
  if (result.error || !result.data?.length) {
    return {
      error: "Could not save attendance. Please try again.",
      values: Object.fromEntries(
        Object.entries(parsed.input).map(([k, v]) => [k, v === null ? "" : String(v)]),
      ),
    };
  }
  revalidatePath("/attendance");
  revalidatePath("/dashboard");
  redirect("/attendance?saved=1");
}

export async function deleteAttendance(id: string): Promise<{ error?: string }> {
  const user = await requireStaff();
  if (user.role !== "admin") return { error: "Only administrators can delete records." };
  if (!isUuid(id)) return { error: "Unknown record." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("attendance").delete().eq("id", id).select("id");
  if (error || !data?.length) return { error: "Could not delete this record." };
  revalidatePath("/attendance");
  revalidatePath("/dashboard");
  redirect("/attendance?deleted=1");
}
