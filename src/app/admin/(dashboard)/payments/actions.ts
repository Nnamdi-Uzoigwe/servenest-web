"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/api";
import { getSession } from "@/lib/session";
import { nairaToKobo } from "@/lib/kobo";
import type { PaymentRefund } from "@/lib/types";

export interface RefundState {
  error?: string;
  amountError?: string;
  reasonError?: string;
  success?: string;
  // Set when the refund was sent but Paystack has not confirmed it
  warning?: string;
}

export interface SyncState {
  error?: string;
  success?: string;
}

const PAYMENT_REF = /^SN[PO]-[A-Z0-9-]+$/i;
const ID = /^[a-f0-9]{24}$/i;

const failure = (err: unknown) =>
  err instanceof ApiError ? err.message : "Something went wrong. Please try again.";

function detail(err: unknown, key: string): string | undefined {
  if (!(err instanceof ApiError) || !err.details) return undefined;
  const value = err.details[key];
  return Array.isArray(value) ? String(value[0]) : value ? String(value) : undefined;
}

// Only administrators can refund. The buttons are hidden from dispatchers, but this is the check that counts.
async function adminProblem(): Promise<string | null> {
  const session = await getSession();
  if (!session.ok) return "Your session has ended. Please sign in again.";
  if (session.user.role !== "admin") return "Only administrators can refund a payment.";
  return null;
}

export async function refundAction(_prev: RefundState, formData: FormData): Promise<RefundState> {
  const problem = await adminProblem();
  if (problem) return { error: problem };

  const reference = String(formData.get("reference") ?? "");
  if (!PAYMENT_REF.test(reference)) {
    return { error: "That request was not valid. Refresh the page and try again." };
  }

  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 5) return { reasonError: "Give a reason of at least 5 characters" };
  if (reason.length > 300) return { reasonError: "Keep the reason under 300 characters" };

  // "full" refunds everything that is left, so no amount is sent
  let amount: number | undefined;
  if (formData.get("mode") === "part") {
    const kobo = nairaToKobo(String(formData.get("amount") ?? ""));
    if (kobo === null || kobo <= 0) return { amountError: "Enter an amount, for example 5000 or 1500.50" };
    amount = kobo;
  }

  try {
    const refund = await api<PaymentRefund>(`/admin/payments/${reference}/refund`, {
      method: "POST",
      body: { reason, ...(amount ? { amount } : {}) },
    });

    revalidatePath("/admin", "layout");

    if (refund.status === "unconfirmed") {
      return {
        success: "Refund sent",
        warning:
          "Paystack did not confirm it. Check the Paystack dashboard before trying again, so the customer is not refunded twice.",
      };
    }
    return { success: "Refund recorded" };
  } catch (err) {
    const amountError = detail(err, "amount");
    if (amountError) return { amountError };
    return { error: failure(err) };
  }
}

export async function syncRefundAction(_prev: SyncState, formData: FormData): Promise<SyncState> {
  const problem = await adminProblem();
  if (problem) return { error: problem };

  const reference = String(formData.get("reference") ?? "");
  const refundId = String(formData.get("refundId") ?? "");
  if (!PAYMENT_REF.test(reference) || !ID.test(refundId)) {
    return { error: "That request was not valid. Refresh the page and try again." };
  }

  try {
    await api(`/admin/payments/${reference}/refunds/${refundId}/sync`, { method: "POST", body: {} });
  } catch (err) {
    return { error: failure(err) };
  }

  revalidatePath("/admin", "layout");
  return { success: "Checked with Paystack" };
}