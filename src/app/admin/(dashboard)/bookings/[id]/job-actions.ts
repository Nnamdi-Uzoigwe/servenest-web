"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/api";
import { getSession } from "@/lib/session";

export interface ResolveState {
  error?: string;
  resolutionError?: string;
  success?: string;
}

const REF = /^(SN-\d{6,}|[a-f0-9]{24})$/i;
const ID = /^[a-f0-9]{24}$/i;

// Administrators and dispatchers can both follow up on a problem, and the API checks the role again
export async function resolveIssueAction(
  _prev: ResolveState,
  formData: FormData
): Promise<ResolveState> {
  const session = await getSession();
  if (!session.ok) return { error: "Your session has ended. Please sign in again." };

  const ref = String(formData.get("ref") ?? "");
  const issueId = String(formData.get("issueId") ?? "");
  if (!REF.test(ref) || !ID.test(issueId)) {
    return { error: "That request was not valid. Refresh the page and try again." };
  }

  const resolution = String(formData.get("resolution") ?? "").trim();
  if (resolution.length < 5) {
    return { resolutionError: "Say what you did, in at least 5 characters" };
  }
  if (resolution.length > 500) return { resolutionError: "Keep it under 500 characters" };

  try {
    await api(`/admin/bookings/${ref}/issues/${issueId}/resolve`, {
      method: "POST",
      body: { resolution },
    });
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : "Something went wrong. Please try again." };
  }

  // Refreshes this page, the lists and the notice above the Bookings list
  revalidatePath("/admin", "layout");
  return { success: "Marked as followed up" };
}