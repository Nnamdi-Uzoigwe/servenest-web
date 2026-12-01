"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/api";
import { nairaToKobo } from "@/lib/money";
import { getSession } from "@/lib/session";

export interface QuoteFormState {
  error?: string;
  // Keyed by the item's position in the list, starting at 0
  itemErrors?: Record<number, { label?: string; quantity?: string; price?: string }>;
  fieldErrors?: { items?: string; discount?: string; notes?: string; validDays?: string };
  success?: string;
}

export interface WithdrawState {
  error?: string;
  reasonError?: string;
  success?: string;
}

const REF = /^(SN-\d{6,}|[a-f0-9]{24})$/i;
const MAX_ITEMS = 20;
// The same limit as the API: 1,000,000 naira for a single unit, in kobo
const MAX_UNIT_PRICE = 100_000_000;

export async function sendQuoteAction(
  _prev: QuoteFormState,
  formData: FormData
): Promise<QuoteFormState> {
  // Administrators and dispatchers can both send quotes, and the API checks the role again
  const session = await getSession();
  if (!session.ok) return { error: "Your session has ended. Please sign in again." };

  const ref = String(formData.get("ref") ?? "");
  if (!REF.test(ref)) return { error: "That booking is not valid. Refresh the page and try again." };

  const labels = formData.getAll("label").map(String);
  const quantities = formData.getAll("quantity").map(String);
  const prices = formData.getAll("price").map(String);

  if (
    labels.length === 0 ||
    labels.length > MAX_ITEMS ||
    quantities.length !== labels.length ||
    prices.length !== labels.length
  ) {
    return { fieldErrors: { items: `Add between 1 and ${MAX_ITEMS} items` } };
  }

  const itemErrors: NonNullable<QuoteFormState["itemErrors"]> = {};
  const items: { label: string; quantity: number; unitPrice: number }[] = [];

  labels.forEach((rawLabel, i) => {
    const label = rawLabel.trim();
    const quantityText = quantities[i].trim();
    const price = nairaToKobo(prices[i].trim());
    const errors: { label?: string; quantity?: string; price?: string } = {};

    if (label.length < 2) errors.label = "Name this item";
    else if (label.length > 80) errors.label = "Keep it under 80 characters";

    if (!/^\d{1,3}$/.test(quantityText) || Number(quantityText) < 1) errors.quantity = "1 to 999";

    if (price === null) errors.price = "Enter an amount in naira";
    else if (price > MAX_UNIT_PRICE) errors.price = "Up to ₦1,000,000";

    if (Object.keys(errors).length > 0) itemErrors[i] = errors;
    else items.push({ label, quantity: Number(quantityText), unitPrice: price! });
  });

  const fieldErrors: NonNullable<QuoteFormState["fieldErrors"]> = {};

  const discountText = String(formData.get("discount") ?? "").trim();
  const discount = discountText === "" ? 0 : nairaToKobo(discountText);
  if (discount === null) fieldErrors.discount = "Enter an amount in naira";

  const notes = String(formData.get("notes") ?? "").trim();
  if (notes.length > 500) fieldErrors.notes = "Keep the notes under 500 characters";

  const validDays = Number(formData.get("validDays"));
  if (!Number.isInteger(validDays) || validDays < 1 || validDays > 14) {
    fieldErrors.validDays = "Choose between 1 and 14 days";
  }

  if (Object.keys(itemErrors).length > 0 || Object.keys(fieldErrors).length > 0) {
    return { itemErrors, fieldErrors };
  }

  try {
    await api(`/admin/bookings/${ref}/quotes`, {
      method: "POST",
      body: { items, discount, notes, validDays },
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 400 && err.details) {
      const pick = (key: string) => {
        const value = err.details?.[key];
        return Array.isArray(value) ? String(value[0]) : value ? String(value) : undefined;
      };
      const fromApi = {
        items: pick("items"),
        discount: pick("discount"),
        notes: pick("notes"),
        validDays: pick("validDays"),
      };
      if (Object.values(fromApi).some(Boolean)) return { fieldErrors: fromApi };
    }
    return { error: err instanceof ApiError ? err.message : "Something went wrong. Please try again." };
  }

  // Refreshes the sidebar badge, the overview and this booking's page
  revalidatePath("/admin", "layout");
  return { success: "Quote sent to the customer" };
}

export async function withdrawQuoteAction(
  _prev: WithdrawState,
  formData: FormData
): Promise<WithdrawState> {
  const session = await getSession();
  if (!session.ok) return { error: "Your session has ended. Please sign in again." };

  const ref = String(formData.get("ref") ?? "");
  if (!REF.test(ref)) return { error: "That booking is not valid. Refresh the page and try again." };

  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 5) return { reasonError: "Give a reason of at least 5 characters" };
  if (reason.length > 500) return { reasonError: "Keep the reason under 500 characters" };

  try {
    await api(`/admin/bookings/${ref}/quotes/current/withdraw`, {
      method: "POST",
      body: { reason },
    });
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : "Something went wrong. Please try again." };
  }

  revalidatePath("/admin", "layout");
  return { success: "Quote withdrawn" };
}