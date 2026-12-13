"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireFinance } from "@/lib/auth";
import {
  KIND_CONFIG,
  isUuid,
  parseFinanceForm,
  type FinanceFormState,
  type FinanceKind,
} from "@/lib/finance/fields";
import { createClient } from "@/lib/supabase/server";

function rowFor(kind: FinanceKind, input: ReturnType<typeof parseFinanceForm> & { ok: true }) {
  const i = input.input;
  const common = {
    category_id: i.category_id,
    amount: i.amount,
    payment_method: i.payment_method,
    reference: i.reference,
    notes: i.notes,
  };
  return kind === "income"
    ? { ...common, received_on: i.date, member_id: i.member_id }
    : { ...common, spent_on: i.date, payee: i.payee };
}

/** Creates (id = null) or updates an income/expense entry. */
export async function saveEntry(
  kind: FinanceKind,
  id: string | null,
  _prev: FinanceFormState,
  formData: FormData,
): Promise<FinanceFormState> {
  await requireFinance();
  if (kind !== "income" && kind !== "expense") return { error: "Unknown entry type." };
  if (id !== null && !isUuid(id)) return { error: "Unknown entry." };

  const parsed = parseFinanceForm(kind, formData);
  if (!parsed.ok) return parsed.state;

  const supabase = await createClient();
  const table = kind === "income" ? "incomes" : "expenses";
  const row = rowFor(kind, parsed);
  const { path, singular } = KIND_CONFIG[kind];

  const result =
    id === null
      ? await supabase.from(table).insert(row as never).select("id")
      : await supabase.from(table).update(row as never).eq("id", id).select("id");

  if (result.error || !result.data || result.data.length === 0) {
    const fkCategory = result.error?.code === "23503";
    return {
      error: fkCategory
        ? "That category isn't valid for this entry."
        : `Could not save the ${singular}. Please try again.`,
      values: Object.fromEntries(
        Array.from(formData.entries())
          .filter(([k]) => !k.startsWith("$"))
          .map(([k, v]) => [k, String(v)]),
      ),
    };
  }

  revalidatePath(path);
  revalidatePath("/dashboard");
  revalidatePath("/reports");
  if (id === null && formData.get("next") === "another") {
    redirect(`${path}/new?added=1`);
  }
  redirect(`${path}?saved=1`);
}

export async function deleteEntry(kind: FinanceKind, id: string): Promise<{ error?: string }> {
  const user = await requireFinance();
  if (user.role !== "admin") return { error: "Only administrators can delete entries." };
  if (!isUuid(id)) return { error: "Unknown entry." };

  const supabase = await createClient();
  const table = kind === "income" ? "incomes" : "expenses";
  const { data, error } = await supabase.from(table).delete().eq("id", id).select("id");
  if (error || !data || data.length === 0) return { error: "Could not delete this entry." };

  const { path } = KIND_CONFIG[kind];
  revalidatePath(path);
  revalidatePath("/dashboard");
  revalidatePath("/reports");
  redirect(`${path}?deleted=1`);
}
