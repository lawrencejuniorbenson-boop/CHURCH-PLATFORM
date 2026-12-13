import { isIsoDate } from "@/lib/dates";

export type AttendanceInput = {
  held_on: string;
  service_name: string;
  men: number;
  women: number;
  children: number;
  first_timers: number;
  notes: string | null;
};

export type AttendanceFormState = {
  error?: string;
  fieldErrors?: Partial<Record<keyof AttendanceInput, string>>;
  values?: Partial<Record<keyof AttendanceInput, string>>;
};

export const COUNT_FIELDS = [
  ["men", "Men"],
  ["women", "Women"],
  ["children", "Children"],
  ["first_timers", "First-timers (of the total)"],
] as const;

export function parseAttendanceForm(
  formData: FormData,
): { ok: true; input: AttendanceInput } | { ok: false; state: AttendanceFormState } {
  const text = (k: string, max: number) => String(formData.get(k) ?? "").trim().slice(0, max);
  const values = {
    held_on: text("held_on", 10),
    service_name: text("service_name", 120),
    men: text("men", 7) || "0",
    women: text("women", 7) || "0",
    children: text("children", 7) || "0",
    first_timers: text("first_timers", 7) || "0",
    notes: text("notes", 2000),
  };
  const fieldErrors: AttendanceFormState["fieldErrors"] = {};
  if (!isIsoDate(values.held_on)) fieldErrors.held_on = "Enter a valid date.";
  if (!values.service_name) fieldErrors.service_name = "Enter the service or meeting name.";
  const counts: Record<string, number> = {};
  for (const [k] of COUNT_FIELDS) {
    const raw = values[k];
    if (!/^\d{1,6}$/.test(raw) || Number(raw) > 100000) fieldErrors[k] = "Enter a whole number.";
    counts[k] = Number(raw);
  }
  if (!fieldErrors.first_timers && counts.first_timers > counts.men + counts.women + counts.children)
    fieldErrors.first_timers = "Can't be more than the total.";

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, state: { error: "Please fix the highlighted fields.", fieldErrors, values } };
  }
  return {
    ok: true,
    input: {
      held_on: values.held_on,
      service_name: values.service_name,
      men: counts.men,
      women: counts.women,
      children: counts.children,
      first_timers: counts.first_timers,
      notes: values.notes || null,
    },
  };
}
