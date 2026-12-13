// Shared by server and client: income/expense form parsing and labels.
import { isIsoDate } from "@/lib/dates";

export type FinanceKind = "income" | "expense";

export const PAYMENT_METHODS = [
  "cash",
  "mobile_money",
  "bank_transfer",
  "cheque",
  "card",
  "other",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  mobile_money: "Mobile money",
  bank_transfer: "Bank transfer",
  cheque: "Cheque",
  card: "Card",
  other: "Other",
};

export const KIND_CONFIG = {
  income: {
    title: "Income",
    singular: "income",
    path: "/income",
    dateLabel: "Date received",
    dateField: "received_on",
  },
  expense: {
    title: "Expenses",
    singular: "expense",
    path: "/expenses",
    dateLabel: "Date paid",
    dateField: "spent_on",
  },
} as const;

export type FinanceInput = {
  date: string;
  category_id: string;
  amount: number;
  payment_method: PaymentMethod;
  reference: string | null;
  notes: string | null;
  member_id: string | null; // income only
  payee: string | null; // expense only
};

export type FinanceFormValues = Partial<Record<keyof FinanceInput, string>>;

export type FinanceFormState = {
  error?: string;
  fieldErrors?: Partial<Record<keyof FinanceInput, string>>;
  values?: FinanceFormValues;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const AMOUNT_RE = /^\d{1,12}(\.\d{1,2})?$/;

export function isUuid(v: string): boolean {
  return UUID_RE.test(v);
}

export function parseFinanceForm(
  kind: FinanceKind,
  formData: FormData,
): { ok: true; input: FinanceInput } | { ok: false; state: FinanceFormState } {
  const text = (k: string, max: number) =>
    String(formData.get(k) ?? "").trim().slice(0, max);

  const values: FinanceFormValues = {
    date: text("date", 10),
    category_id: text("category_id", 36),
    amount: text("amount", 20).replace(/,/g, ""),
    payment_method: text("payment_method", 20),
    reference: text("reference", 120),
    notes: text("notes", 2000),
    member_id: kind === "income" ? text("member_id", 36) : "",
    payee: kind === "expense" ? text("payee", 120) : "",
  };

  const fieldErrors: FinanceFormState["fieldErrors"] = {};
  if (!values.date || !isIsoDate(values.date)) fieldErrors.date = "Enter a valid date.";
  if (!values.category_id || !isUuid(values.category_id))
    fieldErrors.category_id = "Choose a category.";
  const amount = Number(values.amount);
  if (!AMOUNT_RE.test(values.amount ?? "") || !(amount > 0))
    fieldErrors.amount = "Enter an amount greater than 0, with at most 2 decimals.";
  if (!PAYMENT_METHODS.includes(values.payment_method as PaymentMethod))
    fieldErrors.payment_method = "Choose a payment method.";
  if (values.member_id && !isUuid(values.member_id))
    fieldErrors.member_id = "Choose a member from the list.";

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, state: { error: "Please fix the highlighted fields.", fieldErrors, values } };
  }

  const orNull = (v: string | undefined) => (v ? v : null);
  return {
    ok: true,
    input: {
      date: values.date!,
      category_id: values.category_id!,
      amount: Math.round(amount * 100) / 100,
      payment_method: values.payment_method as PaymentMethod,
      reference: orNull(values.reference),
      notes: orNull(values.notes),
      member_id: kind === "income" ? orNull(values.member_id) : null,
      payee: kind === "expense" ? orNull(values.payee) : null,
    },
  };
}
