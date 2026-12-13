// Date helpers. Dates are plain "YYYY-MM-DD" strings, as stored in Postgres.

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(v: string): boolean {
  if (!DATE_RE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function startOfMonthIso(date = todayIso()): string {
  return `${date.slice(0, 7)}-01`;
}

export function startOfYearIso(date = todayIso()): string {
  return `${date.slice(0, 4)}-01-01`;
}

export function monthsAgoStartIso(months: number, date = todayIso()): string {
  const [y, m] = date.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 - months, 1));
  return d.toISOString().slice(0, 10);
}

/** Reads ?from=&to= with safe defaults (this month). Swaps if reversed. */
export function readRange(
  from: string | undefined,
  to: string | undefined,
  defaults: { from: string; to: string } = { from: startOfMonthIso(), to: todayIso() },
): { from: string; to: string } {
  let f = from && isIsoDate(from) ? from : defaults.from;
  let t = to && isIsoDate(to) ? to : defaults.to;
  if (f > t) [f, t] = [t, f];
  return { from: f, to: t };
}

export function one(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}
