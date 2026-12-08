import "server-only";
import { api } from "@/lib/api";
import type { CandidatesResponse } from "@/lib/types";

// Approved technicians for a booking, best match first, with how well each one fits
export function getCandidates(idOrRef: string, search?: string) {
  const qs = search ? `?q=${encodeURIComponent(search)}` : "";
  return api<CandidatesResponse>(`/admin/bookings/${encodeURIComponent(idOrRef)}/candidates${qs}`);
}