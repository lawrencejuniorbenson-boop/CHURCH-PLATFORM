import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

async function getSupabaseStatus() {
  await connection(); // check live on every request, never at build time
  if (!isSupabaseConfigured) {
    return {
      ok: false,
      message:
        "Not configured: copy .env.example to .env.local and add your project URL and publishable key.",
    };
  }
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.getClaims();
    if (error) {
      return { ok: false, message: `Reached Supabase, but auth returned: ${error.message}` };
    }
    return { ok: true, message: "Connected to Supabase." };
  } catch (e) {
    return { ok: false, message: `Could not reach Supabase: ${(e as Error).message}` };
  }
}

async function SupabaseStatus() {
  const status = await getSupabaseStatus();
  return (
    <div
      className={`rounded-lg border p-4 ${status.ok ? "border-green-600" : "border-amber-600"}`}
    >
      <p className="font-medium">Supabase</p>
      <p className="text-sm">{status.message}</p>
    </div>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 p-8">
      <h1 className="text-3xl font-semibold">Church Platform</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Staff tools for managing the church community.
      </p>
      <Link href="/dashboard" className="btn-primary self-start">
        Staff sign in
      </Link>
      <Suspense
        fallback={
          <div className="rounded-lg border p-4 text-sm">Checking Supabase…</div>
        }
      >
        <SupabaseStatus />
      </Suspense>
    </main>
  );
}
