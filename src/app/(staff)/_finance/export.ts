import "server-only";
import { canManageFinance, requireStaff } from "@/lib/auth";
import { readRange } from "@/lib/dates";
import { KIND_CONFIG, PAYMENT_LABELS, isUuid, type FinanceKind } from "@/lib/finance/fields";
import { listEntries } from "@/lib/finance/queries";

// Quote every cell; neutralise values a spreadsheet would run as a formula.
function cell(v: string | number | null): string {
  let s = v === null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s) && typeof v !== "number") s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function exportCsv(kind: FinanceKind, request: Request): Promise<Response> {
  const user = await requireStaff();
  if (!canManageFinance(user)) return new Response("Forbidden", { status: 403 });

  const url = new URL(request.url);
  const { from, to } = readRange(url.searchParams.get("from") ?? "", url.searchParams.get("to") ?? "");
  const category = url.searchParams.get("category") ?? "";
  const categoryId = isUuid(category) ? category : undefined;

  const { entries } = await listEntries(kind, { from, to, categoryId, limit: 20000 });
  const who = kind === "income" ? "Given by" : "Paid to";
  const lines = [
    ["Date", "Category", who, "Payment method", "Reference", "Amount", "Notes"].map(cell).join(","),
    ...entries.map((e) =>
      [
        e.date,
        e.category,
        kind === "income" ? e.member_name : e.payee,
        PAYMENT_LABELS[e.payment_method],
        e.reference,
        e.amount.toFixed(2),
        e.notes,
      ]
        .map(cell)
        .join(","),
    ),
  ];
  const name = `${KIND_CONFIG[kind].title.toLowerCase()}-${from}-to-${to}.csv`;
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
