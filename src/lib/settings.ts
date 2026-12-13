import "server-only";
import { cache } from "react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type ChurchSettings = { churchName: string; currency: string };

export const getSettings = cache(async (): Promise<ChurchSettings> => {
  await requireStaff();
  const supabase = await createClient();
  const { data } = await supabase
    .from("church_settings")
    .select("church_name, currency")
    .maybeSingle();
  return {
    churchName: data?.church_name ?? "Church Platform",
    currency: data?.currency ?? "USD",
  };
});
