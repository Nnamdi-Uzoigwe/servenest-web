"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/api";
import { getSession } from "@/lib/session";

export interface AssignState {
  error?: string;
  // Under the "why is this job moving" box
  reasonError?: string;
  // Under the "why assign them anyway" box
  overrideError?: string;
  success?: string;
}

export interface ReasonState {
  error?: string;
  reasonError?: string;
  success?: string;
}

const REF = /^(SN-\d{6,}|[a-f0-9]{24})$/i;
const ID = /^[a-f0-9]{24}$/i;

const failure = (err: unknown) =>
  err instanceof ApiError ? err.message : "Something went wrong. Please try again.";

function detail(err: unknown, key: string): string | undefined {
  if (!(err instanceof ApiError) || !err.details) return undefined;
  const value = err.details[key];
  return Array.isArray(value) ? String(value[0]) : value ? String(value) : undefined;
}

// Administrators and dispatchers can both assign, and the API checks the role again
export async function assignTechnicianAction(
  _prev: AssignState,
  formData: FormData
): Promise<AssignState> {
  const session = await getSession();
  if (!session.ok) return { error: "Your session has ended. Please sign in again." };

  const ref = String(formData.get("ref") ?? "");
  const technicianId = String(formData.get("technicianId") ?? "");
  if (!REF.test(ref) || !ID.test(technicianId)) {
    return { error: "That request was not valid. Refresh the page and try again." };
  }

  const mode = formData.get("mode") === "reassign" ? "reassign" : "assign";
  const reason = String(formData.get("reason") ?? "").trim();
  const override = String(formData.get("overrideReason") ?? "").trim();

  if (mode === "reassign" && reason.length < 5) {
    return { reasonError: "Say why this job is moving, in at least 5 characters" };
  }
  if (reason.length > 300) return { reasonError: "Keep the reason under 300 characters" };
  if (override && override.length < 5) {
    return { overrideError: "Give a reason of at least 5 characters" };
  }
  if (override.length > 300) return { overrideError: "Keep the reason under 300 characters" };

  try {
    await api(`/admin/bookings/${ref}/${mode}`, {
      method: "POST",
      body: {
        technicianId,
        ...(mode === "reassign" ? { reason } : {}),
        ...(override ? { overrideReason: override } : {}),
      },
    });
  } catch (err) {
    // The API says this technician needs a reason, so the form shows the box for it
    const needed = detail(err, "overrideReason");
    if (needed) return { overrideError: needed, error: failure(err) };
    return { error: failure(err) };
  }

  // Refreshes the sidebar badge, the queue and every page that shows this booking
  revalidatePath("/admin", "layout");
  return { success: mode === "assign" ? "Technician assigned" : "Technician changed" };
}

export async function unassignAction(_prev: ReasonState, formData: FormData): Promise<ReasonState> {
  const session = await getSession();
  if (!session.ok) return { error: "Your session has ended. Please sign in again." };

  const ref = String(formData.get("ref") ?? "");
  if (!REF.test(ref)) return { error: "That request was not valid. Refresh the page and try again." };

  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 5) return { reasonError: "Give a reason of at least 5 characters" };
  if (reason.length > 300) return { reasonError: "Keep the reason under 300 characters" };

  try {
    await api(`/admin/bookings/${ref}/unassign`, { method: "POST", body: { reason } });
  } catch (err) {
    return { error: failure(err) };
  }

  revalidatePath("/admin", "layout");
  return { success: "Technician removed" };
}

// Administrators only: confirms a booking that was paid another way, until online payment exists
export async function confirmManuallyAction(
  _prev: ReasonState,
  formData: FormData
): Promise<ReasonState> {
  const session = await getSession();
  if (!session.ok) return { error: "Your session has ended. Please sign in again." };
  if (session.user.role !== "admin") {
    return { error: "Only administrators can confirm a booking without online payment." };
  }

  const ref = String(formData.get("ref") ?? "");
  if (!REF.test(ref)) return { error: "That request was not valid. Refresh the page and try again." };

  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 5) return { reasonError: "Give a reason of at least 5 characters" };
  if (reason.length > 300) return { reasonError: "Keep the reason under 300 characters" };

  try {
    await api(`/admin/bookings/${ref}/confirm-manually`, { method: "POST", body: { reason } });
  } catch (err) {
    return { error: failure(err) };
  }

  revalidatePath("/admin", "layout");
  return { success: "Booking confirmed. It is now in Dispatch." };
}