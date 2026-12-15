import "server-only";
import { api } from "@/lib/api";
import type { PaymentDetail, PaymentList, PaymentStatus } from "@/lib/types";

export interface PaymentQuery {
  status?: PaymentStatus;
  method?: "paystack" | "offline";
  // Only payments that need attention
  flagged?: boolean;
  q?: string;
  page?: number;
  limit?: number;
}

export function listPayments(query: PaymentQuery = {}) {
  const sp = new URLSearchParams();

  if (query.status) sp.set("status", query.status);
  if (query.method) sp.set("method", query.method);
  if (query.flagged) sp.set("flagged", "1");
  if (query.q) sp.set("q", query.q);
  if (query.page && query.page > 1) sp.set("page", String(query.page));
  if (query.limit) sp.set("limit", String(query.limit));

  const qs = sp.toString();
  return api<PaymentList>(`/admin/payments${qs ? `?${qs}` : ""}`);
}

export function getPayment(reference: string) {
  return api<PaymentDetail>(`/admin/payments/${encodeURIComponent(reference)}`);
}