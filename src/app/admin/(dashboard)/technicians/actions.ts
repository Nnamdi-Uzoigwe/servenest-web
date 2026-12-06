"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { api, ApiError } from "@/lib/api";
import { getSession } from "@/lib/session";
import { REJECTION_CODES } from "@/lib/trust";
import type { RejectionCode } from "@/lib/types";

export type Decision = "approve" | "reject" | "suspend" | "reactivate";

export interface DecisionState {
  error?: string;
  // Under the reason or note box
  reasonError?: string;
  // Under the list of ticked reasons
  reasonsError?: string;
  success?: string;
}

export interface ReferenceState {
  error?: string;
  noteError?: string;
  success?: string;
}

const MESSAGES: Record<Decision, string> = {
  approve: "Technician approved",
  reject: "Application rejected",
  suspend: "Technician suspended",
  reactivate: "Technician reactivated",
};

const id = z.string().regex(/^[a-f0-9]{24}$/i);
const decisionSchema = z.enum(["approve", "reject", "suspend", "reactivate"]);

// The buttons are hidden from dispatchers, but this is the check that counts
async function adminProblem(): Promise<string | null> {
  const session = await getSession();
  if (!session.ok) return "Your session has ended. Please sign in again.";
  if (session.user.role !== "admin") return "Only administrators can do this.";
  return null;
}

const failure = (err: unknown) =>
  err instanceof ApiError ? err.message : "Something went wrong. Please try again.";

export async function decideAction(
  _prev: DecisionState,
  formData: FormData
): Promise<DecisionState> {
  const problem = await adminProblem();
  if (problem) return { error: problem };

  const techId = id.safeParse(formData.get("id"));
  const decision = decisionSchema.safeParse(formData.get("decision"));
  if (!techId.success || !decision.success) {
    return { error: "That request was not valid. Refresh the page and try again." };
  }

  let body: unknown;

  if (decision.data === "approve") {
    if (formData.get("idReviewed") !== "on") {
      return { error: "Confirm that you checked the government ID." };
    }
    body = { idReviewed: true };
  } else if (decision.data === "reject") {
    const reasons = formData
      .getAll("reasons")
      .map(String)
      .filter((r): r is RejectionCode => REJECTION_CODES.includes(r as RejectionCode));
    const note = String(formData.get("note") ?? "").trim();

    if (reasons.length === 0) return { reasonsError: "Choose at least one reason" };
    if (note.length > 500) return { reasonError: "Keep the note under 500 characters" };
    if (reasons.includes("other") && note.length < 5) {
      return { reasonError: "Explain what is wrong in at least 5 characters" };
    }
    body = { reasons, ...(note ? { note } : {}) };
  } else if (decision.data === "suspend") {
    const reason = String(formData.get("reason") ?? "").trim();
    if (reason.length < 5) return { reasonError: "Give a reason of at least 5 characters" };
    if (reason.length > 500) return { reasonError: "Keep the reason under 500 characters" };
    body = { reason };
  }

  try {
    await api(`/admin/technicians/${techId.data}/${decision.data}`, { method: "POST", body });
  } catch (err) {
    return { error: failure(err) };
  }

  // Refreshes the sidebar badge, the overview, the lists and this page
  revalidatePath("/admin", "layout");
  return { success: MESSAGES[decision.data] };
}

const OUTCOMES = ["vouched", "unreachable", "declined", "pending"] as const;

export async function recordReferenceAction(
  _prev: ReferenceState,
  formData: FormData
): Promise<ReferenceState> {
  const problem = await adminProblem();
  if (problem) return { error: problem };

  const techId = id.safeParse(formData.get("technicianId"));
  const refId = id.safeParse(formData.get("referenceId"));
  if (!techId.success || !refId.success) {
    return { error: "That request was not valid. Refresh the page and try again." };
  }

  const outcome = z.enum(OUTCOMES).safeParse(formData.get("outcome"));
  if (!outcome.success) return { error: "Choose how the call went." };

  const note = String(formData.get("note") ?? "").trim();
  if (note.length > 300) return { noteError: "Keep the note under 300 characters" };

  const needsNote = outcome.data === "unreachable" || outcome.data === "declined";
  if (needsNote && note.length < 5) return { noteError: "Add a note of at least 5 characters" };

  try {
    await api(`/admin/technicians/${techId.data}/references/${refId.data}`, {
      method: "PATCH",
      body: {
        outcome: outcome.data,
        ...(note && outcome.data !== "pending" ? { note } : {}),
      },
    });
  } catch (err) {
    return { error: failure(err) };
  }

  revalidatePath("/admin", "layout");
  return { success: "Saved" };
}