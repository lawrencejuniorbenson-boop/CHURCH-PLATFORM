"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireFinance } from "@/lib/auth";
import { isUuid } from "@/lib/finance/fields";
import { createClient } from "@/lib/supabase/server";

export type FormResult = { error?: string; ok?: string };

export async function updateSettings(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireAdmin();
  const churchName = String(formData.get("church_name") ?? "").trim().slice(0, 120);
  const currency = String(formData.get("currency") ?? "").trim().toUpperCase();
  if (!churchName) return { error: "Enter the church name." };
  if (!/^[A-Z]{3}$/.test(currency)) return { error: "Choose a currency." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("church_settings")
    .update({ church_name: churchName, currency })
    .eq("id", true)
    .select("id");
  if (error || !data?.length) return { error: "Could not save settings." };
  revalidatePath("/", "layout");
  return { ok: "Settings saved." };
}

export async function addCategory(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireFinance();
  const kind = String(formData.get("kind"));
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  if (kind !== "income" && kind !== "expense") return { error: "Unknown category type." };
  if (!name) return { error: "Enter a category name." };
  const supabase = await createClient();
  const { error } = await supabase.from("finance_categories").insert({ kind, name });
  if (error) {
    return { error: error.code === "23505" ? "That category already exists." : "Could not add the category." };
  }
  revalidatePath("/settings");
  return { ok: `Added "${name}".` };
}

export async function setCategoryActive(id: string, active: boolean): Promise<void> {
  await requireFinance();
  if (!isUuid(id)) return;
  const supabase = await createClient();
  await supabase.from("finance_categories").update({ is_active: active }).eq("id", id);
  revalidatePath("/settings");
}
