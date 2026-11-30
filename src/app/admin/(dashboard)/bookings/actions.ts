"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { api, ApiError } from "@/lib/api";
import { getSession } from "@/lib/session";

export type BookingDecision = "approve" | "reject" | "cancel";

export interface BookingDecisionState {
  error?: string;
  reasonError?: string;
  success?: string;
}

export interface RescheduleState {
  error?: string;
  fieldErrors?: { preferredDate?: string; preferredWindow?: string; note?: string };
  success?: string;
}

const REFERENCE = /^(SN-\d{6,}|[a-f0-9]{24})$/i;

const MESSAGES: Record<BookingDecision, string> = {
  approve: "Request approved",
  reject: "Request declined",
  cancel: "Booking cancelled",
};

const decisionSchema = z.object({
  ref: z.string().regex(REFERENCE),
  decision: z.enum(["approve", "reject", "cancel"]),
  reason: z.string().trim().max(500, "Keep the reason under 500 characters"),
});

export async function decideBookingAction(
  _prev: BookingDecisionState,
  formData: FormData
): Promise<BookingDecisionState> {
  // Administrators and dispatchers can both do this, and the API checks the role again
  const session = await getSession();
  if (!session.ok) return { error: "Your session has ended. Please sign in again." };

  const parsed = decisionSchema.safeParse({
    ref: formData.get("ref"),
    decision: formData.get("decision"),
    reason: String(formData.get("reason") ?? ""),
  });

  if (!parsed.success) {
    const reasonIssue = parsed.error.issues.find((i) => i.path[0] === "reason");
    if (reasonIssue) return { reasonError: reasonIssue.message };
    return { error: "That request was not valid. Refresh the page and try again." };
  }

  const { ref, decision, reason } = parsed.data;
  const needsReason = decision !== "approve";

  if (needsReason && reason.length < 5) {
    return { reasonError: "Give a reason of at least 5 characters" };
  }

  try {
    await api(`/admin/bookings/${ref}/${decision}`, {
      method: "POST",
      body: needsReason ? { reason } : undefined,
    });
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : "Something went wrong. Please try again." };
  }

  // Refreshes the sidebar badge, and every list and page that shows this booking
  revalidatePath("/admin", "layout");
  return { success: MESSAGES[decision] };
}

const rescheduleSchema = z.object({
  ref: z.string().regex(REFERENCE),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"),
  preferredWindow: z.enum(["morning", "afternoon", "evening"], "Choose a time window"),
  note: z.string().trim().max(300, "Keep the note under 300 characters"),
});

export async function rescheduleBookingAction(
  _prev: RescheduleState,
  formData: FormData
): Promise<RescheduleState> {
  const session = await getSession();
  if (!session.ok) return { error: "Your session has ended. Please sign in again." };

  const parsed = rescheduleSchema.safeParse({
    ref: formData.get("ref"),
    preferredDate: formData.get("preferredDate"),
    preferredWindow: formData.get("preferredWindow"),
    note: String(formData.get("note") ?? ""),
  });

  if (!parsed.success) {
    const fieldErrors: NonNullable<RescheduleState["fieldErrors"]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "preferredDate" || key === "preferredWindow" || key === "note") {
        fieldErrors[key] ??= issue.message;
      }
    }
    if (Object.keys(fieldErrors).length === 0) {
      return { error: "That request was not valid. Refresh the page and try again." };
    }
    return { fieldErrors };
  }

  const { ref, preferredDate, preferredWindow, note } = parsed.data;

  try {
    await api(`/admin/bookings/${ref}/reschedule`, {
      method: "POST",
      body: { preferredDate, preferredWindow, ...(note ? { note } : {}) },
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 400 && err.details) {
      const pick = (key: string) => {
        const value = err.details?.[key];
        return Array.isArray(value) ? String(value[0]) : value ? String(value) : undefined;
      };
      const fieldErrors = {
        preferredDate: pick("preferredDate"),
        preferredWindow: pick("preferredWindow"),
        note: pick("note"),
      };
      if (fieldErrors.preferredDate || fieldErrors.preferredWindow || fieldErrors.note) {
        return { fieldErrors };
      }
    }
    return { error: err instanceof ApiError ? err.message : "Something went wrong. Please try again." };
  }

  revalidatePath("/admin", "layout");
  return { success: "Booking rescheduled" };
}