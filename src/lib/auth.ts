import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type StaffUser = {
  id: string;
  email: string;
  role: "admin" | "staff";
  displayName: string;
};

/**
 * Returns the signed-in staff member, or redirects.
 * - Not signed in: to /login.
 * - Signed in but not on the staff list: to /not-authorized.
 *
 * This is a convenience check for the UI. The real protection is the
 * Row Level Security in the database, which applies to every query.
 */
export const requireStaff = cache(async (): Promise<StaffUser> => {
  // The auth library reads the clock; keep this out of the prerendered shell.
  await io();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) redirect("/login");

  const { data: staff } = await supabase
    .from("staff")
    .select("role, display_name")
    .eq("user_id", claims.sub)
    .maybeSingle();

  if (!staff) redirect("/not-authorized");

  const email = typeof claims.email === "string" ? claims.email : "";
  return {
    id: claims.sub,
    email,
    role: staff.role,
    displayName: staff.display_name || email,
  };
});
