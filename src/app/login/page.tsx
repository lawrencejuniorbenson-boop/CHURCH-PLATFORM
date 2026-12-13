import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Staff sign in · Church Platform" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Staff sign in</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Accounts are created by a church administrator.
        </p>
      </div>
      <LoginForm />
    </main>
  );
}
