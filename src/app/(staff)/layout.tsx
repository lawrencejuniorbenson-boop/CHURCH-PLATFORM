import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/auth-actions";
import { requireStaff } from "@/lib/auth";

async function CurrentUser() {
  const user = await requireStaff();
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-zinc-600 dark:text-zinc-400">
        {user.displayName}
        {user.role === "admin" && (
          <span className="ml-2 rounded bg-zinc-200 px-1.5 py-0.5 text-xs dark:bg-zinc-800">
            Admin
          </span>
        )}
      </span>
      <form action={signOut}>
        <button type="submit" className="underline-offset-2 hover:underline">
          Sign out
        </button>
      </form>
    </div>
  );
}

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-3">
          <nav className="flex items-center gap-6">
            <Link href="/members" className="font-semibold">
              Church Platform
            </Link>
            <Link href="/members" className="text-sm hover:underline">
              Members
            </Link>
          </nav>
          <Suspense fallback={<span className="text-sm text-zinc-500">…</span>}>
            <CurrentUser />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
