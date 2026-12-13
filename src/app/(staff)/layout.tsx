import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/auth-actions";
import { ROLE_LABELS, canManageFinance, requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { NavLinks } from "./_components/nav-links";

async function Header() {
  const user = await requireStaff();
  const { churchName } = await getSettings();
  const links = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/members", label: "Members" },
    { href: "/attendance", label: "Attendance" },
    ...(canManageFinance(user)
      ? [
          { href: "/income", label: "Income" },
          { href: "/expenses", label: "Expenses" },
          { href: "/reports", label: "Reports" },
        ]
      : []),
    { href: "/settings", label: "Settings" },
    ...(user.role === "admin" ? [{ href: "/staff", label: "Staff" }] : []),
  ];
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-3 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center justify-between gap-4">
        <Link href="/dashboard" className="font-semibold">{churchName}</Link>
        <div className="flex items-center gap-3 text-sm md:hidden">
          <form action={signOut}><button type="submit" className="hover:underline">Sign out</button></form>
        </div>
      </div>
      <NavLinks links={links} />
      <div className="hidden items-center gap-3 text-sm md:flex">
        <span className="text-zinc-600 dark:text-zinc-400">
          {user.displayName}
          <span className="ml-2 rounded bg-zinc-200 px-1.5 py-0.5 text-xs dark:bg-zinc-800">{ROLE_LABELS[user.role]}</span>
        </span>
        <form action={signOut}>
          <button type="submit" className="underline-offset-2 hover:underline">Sign out</button>
        </form>
      </div>
    </div>
  );
}

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-zinc-200 print:hidden dark:border-zinc-800">
        <Suspense fallback={<div className="mx-auto h-12 max-w-6xl px-6" />}>
          <Header />
        </Suspense>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
