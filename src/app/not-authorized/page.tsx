import { signOut } from "@/app/auth-actions";

export default function NotAuthorizedPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Access not approved yet</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        You are signed in, but your account is not on the staff list. Ask a
        church administrator to add you.
      </p>
      <form action={signOut}>
        <button type="submit" className="btn-secondary">
          Sign out
        </button>
      </form>
    </main>
  );
}
