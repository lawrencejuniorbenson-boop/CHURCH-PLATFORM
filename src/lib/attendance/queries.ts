import "server-only";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type AttendanceRecord = {
  id: string;
  held_on: string;
  service_name: string;
  men: number;
  women: number;
  children: number;
  first_timers: number;
  total: number;
  notes: string | null;
};

const SELECT = "id, held_on, service_name, men, women, children, first_timers, total, notes";

export async function listAttendance(opts: { from: string; to: string; limit?: number }) {
  await requireStaff();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("attendance")
    .select(SELECT)
    .gte("held_on", opts.from)
    .lte("held_on", opts.to)
    .order("held_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(opts.limit ?? 500);
  if (error) throw new Error(`Could not load attendance: ${error.message}`);
  return (data ?? []) as AttendanceRecord[];
}

export async function recentAttendance(limit: number) {
  await requireStaff();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("attendance")
    .select(SELECT)
    .order("held_on", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load attendance: ${error.message}`);
  return (data ?? []) as AttendanceRecord[];
}

export async function getAttendance(id: string) {
  await requireStaff();
  const supabase = await createClient();
  const { data, error } = await supabase.from("attendance").select(SELECT).eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load attendance: ${error.message}`);
  return data as AttendanceRecord | null;
}
