import type { Metadata } from "next";
import { Suspense } from "react";
import { canManageFinance, requireStaff } from "@/lib/auth";
import { listCategories } from "@/lib/finance/queries";
import { getSettings } from "@/lib/settings";
import { setCategoryActive } from "./actions";
import { AddCategoryForm, SettingsForm } from "./forms";

export const metadata: Metadata = { title: "Settings · Church Platform" };

export default function SettingsPage() {
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  const user = await requireStaff();
  const settings = await getSettings();
  const finance = canManageFinance(user);
  const [income, expense] = finance
    ? await Promise.all([listCategories("income", true), listCategories("expense", true)])
    : [[], []];

  return (
    <>
      <section className="card flex flex-col gap-4">
        <h2 className="font-semibold">Church</h2>
        {user.role === "admin" ? (
          <SettingsForm churchName={settings.churchName} currency={settings.currency} />
        ) : (
          <p className="text-sm">
            {settings.churchName} · currency {settings.currency}.{" "}
            <span className="text-zinc-500">Only administrators can change these.</span>
          </p>
        )}
      </section>

      {finance && (
        <section className="card flex flex-col gap-4">
          <div>
            <h2 className="font-semibold">Finance categories</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Hidden categories stay on past entries but can&apos;t be chosen for new ones.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            {([["income", "Income", income], ["expense", "Expenses", expense]] as const).map(([kind, title, list]) => (
              <div key={kind} className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold">{title}</h3>
                <ul className="flex flex-col divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
                  {list.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-2 py-1.5">
                      <span className={c.is_active ? "" : "text-zinc-400 line-through"}>{c.name}</span>
                      <form action={setCategoryActive.bind(null, c.id, !c.is_active)}>
                        <button type="submit" className="text-xs underline">
                          {c.is_active ? "Hide" : "Restore"}
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
                <AddCategoryForm kind={kind} />
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
