import "server-only";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { MembershipStatus } from "./fields";

export type MemberListItem = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  status: MembershipStatus;
};

export type Member = MemberListItem & {
  address: string | null;
  date_of_birth: string | null;
  joined_on: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

const PAGE_SIZE = 50;

// Characters with meaning inside a PostgREST filter string. Removing them
// keeps a search term from changing the filter itself.
function cleanSearch(term: string): string {
  return term.replace(/[,()*%\\"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
}

export async function listMembers(options: {
  search?: string;
  status?: string;
  page?: number;
}): Promise<{ members: MemberListItem[]; total: number; pageSize: number }> {
  await requireStaff();
  const supabase = await createClient();

  const page = Math.max(1, options.page ?? 1);
  let query = supabase
    .from("members")
    .select("id, first_name, last_name, email, phone, status", {
      count: "exact",
    })
    .order("last_name", { ascending: true })
    .order("first_name", { ascending: true })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  const search = cleanSearch(options.search ?? "");
  if (search) {
    const words = search.split(" ");
    // Every word must match a name, email or phone.
    for (const word of words) {
      const p = `%${word}%`;
      query = query.or(
        `first_name.ilike.${p},last_name.ilike.${p},email.ilike.${p},phone.ilike.${p}`,
      );
    }
  }

  if (options.status) {
    query = query.eq("status", options.status as MembershipStatus);
  }

  const { data, count, error } = await query;
  if (error) throw new Error(`Could not load members: ${error.message}`);
  return { members: data ?? [], total: count ?? 0, pageSize: PAGE_SIZE };
}

export async function getMember(id: string): Promise<Member | null> {
  await requireStaff();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("members")
    .select(
      "id, first_name, last_name, email, phone, status, address, date_of_birth, joined_on, notes, created_at, updated_at",
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Could not load member: ${error.message}`);
  return data;
}
