"use client";

export default function StaffError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex max-w-md flex-col gap-3">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        The page could not be loaded. Check your connection and try again. If it keeps happening,
        the database may not be set up yet (see the README).
      </p>
      <button type="button" onClick={reset} className="btn-secondary self-start">Try again</button>
    </div>
  );
}
