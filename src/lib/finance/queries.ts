import "server-only";
import { requireFinance } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { FinanceKind, PaymentMethod } from "./fields";

export type Category = { id: string; name: string; is_active: boolean };

export type FinanceEntry = {
  id: string;
  date: string;
  amount: number;
  category_id: string;
  category: string;
  payment_method: PaymentMethod;
  reference: string | null;
  notes: string | null;
  member_id: string | null;
  member_name: string | null;
  payee: string | null;
  updated_at: string;
};

export async function listCategories(kind: FinanceKind, includeInactive = false) {
  const supabase = await createClient();
  let q = supabase
    .from("finance_categories")
    .select("id, name, is_active")
    .eq("kind", kind)
    .order("name");
  if (!includeInactive) q = q.eq("is_active", true);
  const { data, error } = await q;
  if (error) throw new Error(`Could not load categories: ${error.message}`);
  return data as Category[];
}

type IncomeRow = {
  id: string; received_on: string; amount: number; category_id: string;
  payment_method: PaymentMethod; reference: string | null; notes: string | null;
  member_id: string | null; updated_at: string;
  finance_categories: { name: string } | null;
  members: { first_name: string; last_name: string } | null;
};
type ExpenseRow = {
  id: string; spent_on: string; amount: number; category_id: string;
  payment_method: PaymentMethod; reference: string | null; notes: string | null;
  payee: string | null; updated_at: string;
  finance_categories: { name: string } | null;
};

function fromIncome(r: IncomeRow): FinanceEntry {
  return {
    id: r.id, date: r.received_on, amount: Number(r.amount), category_id: r.category_id,
    category: r.finance_categories?.name ?? "—", payment_method: r.payment_method,
    reference: r.reference, notes: r.notes, member_id: r.member_id,
    member_name: r.members ? `${r.members.first_name} ${r.members.last_name}` : null,
    payee: null, updated_at: r.updated_at,
  };
}
function fromExpense(r: ExpenseRow): FinanceEntry {
  return {
    id: r.id, date: r.spent_on, amount: Number(r.amount), category_id: r.category_id,
    category: r.finance_categories?.name ?? "—", payment_method: r.payment_method,
    reference: r.reference, notes: r.notes, member_id: null, member_name: null,
    payee: r.payee, updated_at: r.updated_at,
  };
}

const INCOME_SELECT =
  "id, received_on, amount, category_id, payment_method, reference, notes, member_id, updated_at, finance_categories(name), members(first_name, last_name)";
const EXPENSE_SELECT =
  "id, spent_on, amount, category_id, payment_method, reference, notes, payee, updated_at, finance_categories(name)";

export const PAGE_SIZE = 50;

export async function listEntries(
  kind: FinanceKind,
  opts: { from: string; to: string; categoryId?: string; page?: number; limit?: number },
): Promise<{ entries: FinanceEntry[]; count: number }> {
  await requireFinance();
  const supabase = await createClient();
  const page = Math.max(1, opts.page ?? 1);
  const limit = opts.limit ?? PAGE_SIZE;
  const range: [number, number] = [(page - 1) * limit, page * limit - 1];

  if (kind === "income") {
    let q = supabase
      .from("incomes")
      .select(INCOME_SELECT, { count: "exact" })
      .gte("received_on", opts.from)
      .lte("received_on", opts.to)
      .order("received_on", { ascending: false })
      .order("created_at", { ascending: false })
      .range(...range);
    if (opts.categoryId) q = q.eq("category_id", opts.categoryId);
    const { data, count, error } = await q;
    if (error) throw new Error(`Could not load income: ${error.message}`);
    return { entries: (data as unknown as IncomeRow[]).map(fromIncome), count: count ?? 0 };
  }

  let q = supabase
    .from("expenses")
    .select(EXPENSE_SELECT, { count: "exact" })
    .gte("spent_on", opts.from)
    .lte("spent_on", opts.to)
    .order("spent_on", { ascending: false })
    .order("created_at", { ascending: false })
    .range(...range);
  if (opts.categoryId) q = q.eq("category_id", opts.categoryId);
  const { data, count, error } = await q;
  if (error) throw new Error(`Could not load expenses: ${error.message}`);
  return { entries: (data as unknown as ExpenseRow[]).map(fromExpense), count: count ?? 0 };
}

export async function getEntry(kind: FinanceKind, id: string): Promise<FinanceEntry | null> {
  await requireFinance();
  const supabase = await createClient();
  if (kind === "income") {
    const { data, error } = await supabase.from("incomes").select(INCOME_SELECT).eq("id", id).maybeSingle();
    if (error) throw new Error(`Could not load entry: ${error.message}`);
    return data ? fromIncome(data as unknown as IncomeRow) : null;
  }
  const { data, error } = await supabase.from("expenses").select(EXPENSE_SELECT).eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load entry: ${error.message}`);
  return data ? fromExpense(data as unknown as ExpenseRow) : null;
}

export type CategoryTotal = { kind: FinanceKind; category: string; total: number; entries: number };
export type MonthTotal = { month: string; income: number; expense: number };

export async function categoryTotals(from: string, to: string): Promise<CategoryTotal[]> {
  await requireFinance();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("finance_category_totals", { p_from: from, p_to: to });
  if (error) throw new Error(`Could not load totals: ${error.message}`);
  return (data ?? []).map((r) => ({
    kind: r.kind, category: r.category, total: Number(r.total), entries: Number(r.entries),
  }));
}

export async function monthlyTotals(from: string, to: string): Promise<MonthTotal[]> {
  await requireFinance();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("finance_monthly_totals", { p_from: from, p_to: to });
  if (error) throw new Error(`Could not load totals: ${error.message}`);
  return (data ?? []).map((r) => ({
    month: r.month, income: Number(r.income), expense: Number(r.expense),
  }));
}

/** A member's giving, newest first, for the member page. */
export async function memberGiving(memberId: string, year: number) {
  await requireFinance();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("incomes")
    .select("id, received_on, amount, payment_method, finance_categories(name)")
    .eq("member_id", memberId)
    .gte("received_on", `${year}-01-01`)
    .lte("received_on", `${year}-12-31`)
    .order("received_on", { ascending: false });
  if (error) throw new Error(`Could not load giving: ${error.message}`);
  const rows = (data ?? []).map((r) => ({
    id: r.id,
    date: r.received_on,
    amount: Number(r.amount),
    method: r.payment_method as PaymentMethod,
    category: (r.finance_categories as { name: string } | null)?.name ?? "—",
  }));
  return { rows, total: rows.reduce((s, r) => s + r.amount, 0) };
}

/** Member names for the "given by" picker. */
export async function memberOptions() {
  await requireFinance();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("members")
    .select("id, first_name, last_name")
    .neq("status", "inactive")
    .order("last_name")
    .order("first_name")
    .limit(2000);
  if (error) throw new Error(`Could not load members: ${error.message}`);
  return (data ?? []).map((m) => ({ id: m.id, name: `${m.last_name}, ${m.first_name}` }));
}
