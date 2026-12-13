"use client";

import { useActionState } from "react";
import { addCategory, updateSettings, type FormResult } from "./actions";

const CURRENCIES = [
  ["USD", "US dollar"], ["EUR", "Euro"], ["GBP", "British pound"], ["GHS", "Ghanaian cedi"],
  ["NGN", "Nigerian naira"], ["KES", "Kenyan shilling"], ["ZAR", "South African rand"],
  ["UGX", "Ugandan shilling"], ["TZS", "Tanzanian shilling"], ["LRD", "Liberian dollar"],
  ["SLE", "Sierra Leonean leone"], ["XOF", "West African CFA franc"], ["XAF", "Central African CFA franc"],
  ["CAD", "Canadian dollar"], ["AUD", "Australian dollar"], ["INR", "Indian rupee"],
] as const;

function Result({ state }: { state: FormResult }) {
  if (state.error) return <p role="alert" className="text-sm text-red-600">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm text-green-700 dark:text-green-400">{state.ok}</p>;
  return null;
}

export function SettingsForm({ churchName, currency }: { churchName: string; currency: string }) {
  const [state, action, pending] = useActionState(updateSettings, {});
  const known = CURRENCIES.some(([c]) => c === currency);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">
          Church name
          <input name="church_name" defaultValue={churchName} className="input" maxLength={120} required />
        </label>
        <label className="field">
          Currency
          <select name="currency" defaultValue={currency} className="input">
            {!known && <option value={currency}>{currency}</option>}
            {CURRENCIES.map(([code, name]) => (
              <option key={code} value={code}>{code} – {name}</option>
            ))}
          </select>
        </label>
      </div>
      <Result state={state} />
      <button type="submit" disabled={pending} className="btn-primary self-start">
        {pending ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}

export function AddCategoryForm({ kind }: { kind: "income" | "expense" }) {
  const [state, action, pending] = useActionState(addCategory, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="kind" value={kind} />
      <div className="flex gap-2">
        <input
          name="name"
          placeholder={`New ${kind} category`}
          aria-label={`New ${kind} category`}
          className="input flex-1"
          maxLength={80}
        />
        <button type="submit" disabled={pending} className="btn-secondary">Add</button>
      </div>
      <Result state={state} />
    </form>
  );
}
