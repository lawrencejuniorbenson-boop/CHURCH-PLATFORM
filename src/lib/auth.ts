import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type StaffRole = "admin" | "treasurer" | "staff";

export type StaffUser = {
  id: string;
  email: string;
  role: StaffRole;
  displayName: string;
};

export const ROLE_LABELS: Record<StaffRole, string> = {
  admin: "Admin",
  treasurer: "Treasurer",
  staff: "Staff",
};

/** Admins and treasurers can see and record finances. */
export function canManageFinance(user: StaffUser): boolean {
  return user.role === "admin" || user.role === "treasurer";
}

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

/** For finance pages and actions: admin or treasurer, else back to the dashboard. */
export async function requireFinance(): Promise<StaffUser> {
  const user = await requireStaff();
  if (!canManageFinance(user)) redirect("/dashboard?denied=finance");
  return user;
}

/** For admin-only pages and actions. */
export async function requireAdmin(): Promise<StaffUser> {
  const user = await requireStaff();
  if (user.role !== "admin") redirect("/dashboard?denied=admin");
  return user;
}
