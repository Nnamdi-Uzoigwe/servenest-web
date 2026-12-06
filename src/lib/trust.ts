import type { ReferenceOutcome, ReferenceRelationship, RejectionCode } from "@/lib/types";

export const MIN_REFERENCES = 2;

// "label" is for staff. "message" is the sentence the technician reads in the app.
export const REJECTION_REASONS: { code: RejectionCode; label: string; message: string }[] = [
  { code: "id_missing", label: "Government ID is missing", message: "Your government ID is missing." },
  {
    code: "id_unclear",
    label: "ID photo is not clear enough",
    message: "Your government ID photo is not clear enough to read.",
  },
  {
    code: "id_mismatch",
    label: "Name on the ID does not match",
    message: "The name on your ID does not match your application.",
  },
  {
    code: "certificate_needed",
    label: "Trade certificate needed",
    message: "A trade certificate is needed for the services you chose.",
  },
  {
    code: "details_incomplete",
    label: "Application details are incomplete",
    message: "Some of your application details are incomplete.",
  },
  {
    code: "references_needed",
    label: "References needed",
    message: "We need two references we can reach.",
  },
  {
    code: "reference_unreachable",
    label: "A reference could not be reached",
    message: "We could not reach one of your references.",
  },
  { code: "other", label: "Something else (explain in the note)", message: "" },
];

export const REJECTION_CODES: readonly RejectionCode[] = REJECTION_REASONS.map((r) => r.code);

// The same message the API builds, so the preview matches what the technician reads
export function describeRejection(codes: readonly RejectionCode[], note?: string): string {
  const parts: string[] = [];

  for (const reason of REJECTION_REASONS) {
    if (codes.includes(reason.code) && reason.code !== "other") parts.push(reason.message);
  }
  if (note?.trim()) parts.push(note.trim());

  return parts.join(" ");
}

export const RELATIONSHIP_LABELS: Record<ReferenceRelationship, string> = {
  previous_employer: "Previous employer",
  colleague: "Colleague",
  past_customer: "Past customer",
  community_leader: "Community leader",
  relative: "Relative",
  other: "Other",
};

export const OUTCOME_LABELS: Record<ReferenceOutcome, string> = {
  pending: "Not called yet",
  vouched: "Vouched",
  unreachable: "Could not reach",
  declined: "Declined",
};