import "server-only";
import { api } from "@/lib/api";
import type {
  AdminBookingDetail,
  AdminBookingList,
  AdminQuote,
  BookingStats,
  BookingStatus,
} from "@/lib/types";

export function getBookingStats() {
  return api<BookingStats>("/admin/bookings/stats");
}

export interface BookingQuery {
  status?: BookingStatus;
  q?: string;
  category?: string;
  state?: string;
  city?: string;
  from?: string;
  to?: string;
  sort?: "newest" | "oldest" | "scheduled";
  // Only bookings with a flagged problem that is still open
  issue?: "1";
  page?: number;
  limit?: number;
}

export function listAdminBookings(query: BookingQuery = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }

  const qs = params.toString();
  return api<AdminBookingList>(`/admin/bookings${qs ? `?${qs}` : ""}`);
}

// Accepts the readable reference (SN-000123) or the database id
export function getAdminBooking(idOrRef: string) {
  return api<AdminBookingDetail>(`/admin/bookings/${encodeURIComponent(idOrRef)}`);
}

// Newest version first
export function listBookingQuotes(idOrRef: string) {
  return api<AdminQuote[]>(`/admin/bookings/${encodeURIComponent(idOrRef)}/quotes`);
}