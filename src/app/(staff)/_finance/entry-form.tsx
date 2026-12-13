"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  KIND_CONFIG,
  PAYMENT_LABELS,
  PAYMENT_METHODS,
  type FinanceFormState,
  type FinanceFormValues,
  type FinanceKind,
} from "@/lib/finance/fields";

type Props = {
  kind: FinanceKind;
  action: (prev: FinanceFormState, formData: FormData) => Promise<FinanceFormState>;
  categories: { id: string; name: string }[];
  members: { id: string; name: string }[];
  initial: FinanceFormValues;
  currency: string;
  isNew: boolean;
};

export function EntryForm({ kind, action, categories, members, initial, currency, isNew }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const v = (k: keyof FinanceFormValues) => state.values?.[k] ?? initial[k] ?? "";
  const err = (k: keyof FinanceFormValues) => state.fieldErrors?.[k];
  const cfg = KIND_CONFIG[kind];

  return (
    <form key={JSON.stringify(state.values ?? {})} action={formAction} className="flex flex-col gap-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">
          {cfg.dateLabel} *
          <input name="date" type="date" required defaultValue={v("date")} className="input" aria-invalid={!!err("date") || undefined} />
          {err("date") && <span className="field-error">{err("date")}</span>}
        </label>
        <label className="field">
          Amount ({currency}) *
          <input
            name="amount"
            inputMode="decimal"
            required
            placeholder="0.00"
            defaultValue={v("amount")}
            className="input"
            aria-invalid={!!err("amount") || undefined}
          />
          {err("amount") && <span className="field-error">{err("amount")}</span>}
        </label>
        <label className="field">
          Category *
          <select name="category_id" required defaultValue={v("category_id")} className="input" aria-invalid={!!err("category_id") || undefined}>
            <option value="">Choose…</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {err("category_id") && <span className="field-error">{err("category_id")}</span>}
        </label>
        <label className="field">
          Payment method *
          <select name="payment_method" defaultValue={v("payment_method") || "cash"} className="input">
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>{PAYMENT_LABELS[m]}</option>
            ))}
          </select>
          {err("payment_method") && <span className="field-error">{err("payment_method")}</span>}
        </label>
        {kind === "income" ? (
          <label className="field">
            Given by (optional)
            <select name="member_id" defaultValue={v("member_id")} className="input">
              <option value="">Anonymous / not a member</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
            {err("member_id") && <span className="field-error">{err("member_id")}</span>}
          </label>
        ) : (
          <label className="field">
            Paid to (payee)
            <input name="payee" defaultValue={v("payee")} className="input" maxLength={120} />
          </label>
        )}
        <label className="field">
          Reference / receipt no.
          <input name="reference" defaultValue={v("reference")} className="input" maxLength={120} />
        </label>
      </div>
      <label className="field">
        Notes
        <textarea name="notes" rows={3} defaultValue={v("notes")} className="input" maxLength={2000} />
      </label>

      {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}

      <div className="flex flex-wrap gap-3">
        <button type="submit" name="next" value="list" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : isNew ? `Save ${cfg.singular}` : "Save changes"}
        </button>
        {isNew && (
          <button type="submit" name="next" value="another" disabled={pending} className="btn-secondary">
            Save and add another
          </button>
        )}
        <Link href={cfg.path} className="btn-secondary">Cancel</Link>
      </div>
    </form>
  );
}
