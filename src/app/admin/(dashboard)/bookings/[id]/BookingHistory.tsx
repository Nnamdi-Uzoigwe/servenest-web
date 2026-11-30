import clsx from "clsx";
import { bookingStatusStyles } from "@/components/bookings/BookingStatusChip";
import { formatDateTime } from "@/lib/format";
import type { BookingHistoryEvent, BookingStatus } from "@/lib/types";

// What each step is called in the log, in staff wording
const LABELS: Record<BookingStatus, string> = {
  pending_review: "Request sent",
  awaiting_quotation: "Preparing quote",
  quote_sent: "Quote sent",
  awaiting_payment: "Quote accepted",
  confirmed: "Confirmed",
  assigned: "Technician assigned",
  ongoing: "Work started",
  completed: "Completed",
  cancelled: "Cancelled",
  rejected: "Declined",
};

function describe(event: BookingHistoryEvent) {
  // A reschedule keeps the booking's status, so it is recognised by its note
  const rescheduled = event.note?.startsWith("Rescheduled to") ?? false;
  return { label: rescheduled ? "Rescheduled" : LABELS[event.status], rescheduled };
}

export function BookingHistory({ events }: { events: BookingHistoryEvent[] }) {
  // Oldest first, like a job log
  return (
    <ol>
      {events.map((event, i) => {
        const { label, rescheduled } = describe(event);
        const dot = rescheduled ? "bg-brass" : bookingStatusStyles[event.status].dot;
        const by = event.by?.fullName ?? "the system";
        const role = event.by?.role ?? event.byRole;

        return (
          <li key={`${event.at}-${i}`} className="relative pb-6 pl-7 last:pb-0">
            {i < events.length - 1 ? (
              <span className="absolute bottom-0 left-1.25 top-5 w-0.5 bg-line" aria-hidden />
            ) : null}
            <span className={clsx("absolute left-0 top-1.5 size-3 rounded-full", dot)} aria-hidden />

            <p className="text-body">
              <span className="font-medium text-ink">{label}</span>{" "}
              <span className="text-muted">
                by {by}
                {role ? ` (${role})` : ""}
              </span>
            </p>
            <p className="text-sm text-subtle">{formatDateTime(event.at)}</p>

            {event.note ? (
              <blockquote className="mt-2 border-l-2 border-champagne-deep pl-3 text-sm text-body">
                {event.note}
              </blockquote>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}