import Link from "next/link";
import { monthsAgoStartIso, startOfMonthIso, startOfYearIso, todayIso } from "@/lib/dates";

type Props = {
  basePath: string;
  from: string;
  to: string;
  extra?: React.ReactNode; // extra filter inputs
  keep?: Record<string, string>;
};

/** GET form with from/to dates and quick-range links. */
export function RangeFilter({ basePath, from, to, extra, keep = {} }: Props) {
  const today = todayIso();
  const quick = [
    { label: "This month", from: startOfMonthIso(today), to: today },
    { label: "Last 3 months", from: monthsAgoStartIso(2, today), to: today },
    { label: "This year", from: startOfYearIso(today), to: today },
  ];
  const href = (f: string, t: string) => {
    const sp = new URLSearchParams({ ...keep, from: f, to: t });
    return `${basePath}?${sp.toString()}`;
  };
  return (
    <div className="flex flex-col gap-3">
      <form method="get" className="flex flex-wrap items-end gap-3">
        {Object.entries(keep).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        <label className="field">
          From
          <input type="date" name="from" defaultValue={from} className="input" />
        </label>
        <label className="field">
          To
          <input type="date" name="to" defaultValue={to} className="input" />
        </label>
        {extra}
        <button type="submit" className="btn-secondary">Apply</button>
      </form>
      <div className="flex flex-wrap gap-4 text-sm">
        {quick.map((q) => {
          const active = q.from === from && q.to === to;
          return (
            <Link
              key={q.label}
              href={href(q.from, q.to)}
              className={active ? "font-semibold underline" : "underline-offset-2 hover:underline"}
            >
              {q.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
