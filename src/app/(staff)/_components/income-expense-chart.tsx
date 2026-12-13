import { formatMoney, formatMonth } from "@/lib/format";
import type { MonthTotal } from "@/lib/finance/queries";

/**
 * Grouped bars: income vs expenses per month. Pure HTML/CSS (no JS).
 * Hovering or focusing a month shows its exact figures; a table of the same
 * numbers sits alongside wherever this is used.
 */
export function IncomeExpenseChart({ data, currency }: { data: MonthTotal[]; currency: string }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const height = 160;
  return (
    <figure className="flex flex-col gap-3">
      <div className="flex gap-4 text-xs text-zinc-600 dark:text-zinc-400" aria-hidden>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[var(--series-income)]" />Income
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[var(--series-expense)]" />Expenses
        </span>
      </div>
      <div
        className="flex items-end gap-2 border-b border-zinc-300 dark:border-zinc-700"
        style={{ height }}
        role="img"
        aria-label={`Income and expenses by month: ${data
          .map((d) => `${formatMonth(d.month)} income ${formatMoney(d.income, currency)}, expenses ${formatMoney(d.expense, currency)}`)
          .join("; ")}`}
      >
        {data.map((d) => {
          const net = d.income - d.expense;
          return (
            <div
              key={d.month}
              tabIndex={0}
              className="group relative flex h-full flex-1 items-end justify-center gap-[2px] rounded-sm outline-none hover:bg-zinc-100 focus-visible:bg-zinc-100 dark:hover:bg-zinc-900 dark:focus-visible:bg-zinc-900"
            >
              <span
                className="w-full max-w-5 rounded-t bg-[var(--series-income)]"
                style={{ height: `${(d.income / max) * 100}%`, minHeight: d.income > 0 ? 2 : 0 }}
              />
              <span
                className="w-full max-w-5 rounded-t bg-[var(--series-expense)]"
                style={{ height: `${(d.expense / max) * 100}%`, minHeight: d.expense > 0 ? 2 : 0 }}
              />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs shadow-md group-hover:block group-focus-visible:block dark:border-zinc-700 dark:bg-zinc-900">
                <strong className="block">{formatMonth(d.month)}</strong>
                <span className="block tabular-nums">Income {formatMoney(d.income, currency)}</span>
                <span className="block tabular-nums">Expenses {formatMoney(d.expense, currency)}</span>
                <span className="block tabular-nums">Net {formatMoney(net, currency)}</span>
              </span>
            </div>
          );
        })}
      </div>
      <div className="flex gap-2 text-[11px] text-zinc-500" aria-hidden>
        {data.map((d) => (
          <span key={d.month} className="flex-1 text-center">{formatMonth(d.month).slice(0, 3)}</span>
        ))}
      </div>
    </figure>
  );
}
