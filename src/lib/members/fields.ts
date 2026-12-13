// Shared between server and client: labels and form parsing for members.

export const MEMBERSHIP_STATUSES = [
  "visitor",
  "regular_attender",
  "member",
  "inactive",
] as const;

export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];

export const STATUS_LABELS: Record<MembershipStatus, string> = {
  visitor: "Visitor",
  regular_attender: "Regular attender",
  member: "Member",
  inactive: "Inactive",
};

export type MemberInput = {
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  date_of_birth: string | null;
  status: MembershipStatus;
  joined_on: string | null;
  notes: string | null;
};

export type MemberFormState = {
  error?: string;
  fieldErrors?: Partial<Record<keyof MemberInput, string>>;
  values?: Partial<Record<keyof MemberInput, string>>;
};

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function text(formData: FormData, key: string, max = 200): string {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

/** Parses and validates the member form. Returns either input or errors. */
export function parseMemberForm(
  formData: FormData,
):
  | { ok: true; input: MemberInput }
  | { ok: false; state: MemberFormState } {
  const values = {
    first_name: text(formData, "first_name", 100),
    last_name: text(formData, "last_name", 100),
    email: text(formData, "email", 254),
    phone: text(formData, "phone", 40),
    address: text(formData, "address", 300),
    date_of_birth: text(formData, "date_of_birth", 10),
    status: text(formData, "status", 30),
    joined_on: text(formData, "joined_on", 10),
    notes: text(formData, "notes", 5000),
  };

  const fieldErrors: MemberFormState["fieldErrors"] = {};
  if (!values.first_name) fieldErrors.first_name = "First name is required.";
  if (!values.last_name) fieldErrors.last_name = "Last name is required.";
  if (values.email && !EMAIL_RE.test(values.email))
    fieldErrors.email = "Enter a valid email address.";
  if (!MEMBERSHIP_STATUSES.includes(values.status as MembershipStatus))
    fieldErrors.status = "Choose a status.";
  for (const key of ["date_of_birth", "joined_on"] as const) {
    if (values[key] && !DATE_RE.test(values[key]))
      fieldErrors[key] = "Enter a valid date.";
  }
  const today = new Date().toISOString().slice(0, 10);
  if (values.date_of_birth && values.date_of_birth > today)
    fieldErrors.date_of_birth = "Date of birth can't be in the future.";

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      state: { error: "Please fix the highlighted fields.", fieldErrors, values },
    };
  }

  const orNull = (v: string) => (v === "" ? null : v);
  return {
    ok: true,
    input: {
      first_name: values.first_name,
      last_name: values.last_name,
      email: orNull(values.email.toLowerCase()),
      phone: orNull(values.phone),
      address: orNull(values.address),
      date_of_birth: orNull(values.date_of_birth),
      status: values.status as MembershipStatus,
      joined_on: orNull(values.joined_on),
      notes: orNull(values.notes),
    },
  };
}
