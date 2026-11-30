import clsx from "clsx";
import type { BookingStatus } from "@/lib/types";

// Tailwind needs full class names written out, so each status lists its own
export const bookingStatusStyles: Record<
  BookingStatus,
  { label: string; chip: string; dot: string }
> = {
  pending_review: { label: "Needs review", chip: "bg-warning-soft text-warning", dot: "bg-warning" },
  awaiting_quotation: { label: "Needs quote", chip: "bg-warning-soft text-warning", dot: "bg-warning" },
  quote_sent: { label: "Quote sent", chip: "bg-champagne text-ink", dot: "bg-brass" },
  awaiting_payment: { label: "Awaiting payment", chip: "bg-warning-soft text-warning", dot: "bg-warning" },
  confirmed: { label: "Confirmed", chip: "bg-success-soft text-success", dot: "bg-success" },
  assigned: { label: "Assigned", chip: "bg-success-soft text-success", dot: "bg-success" },
  ongoing: { label: "In progress", chip: "bg-champagne text-ink", dot: "bg-ink" },
  completed: { label: "Completed", chip: "bg-success-soft text-success", dot: "bg-success" },
  cancelled: { label: "Cancelled", chip: "bg-field text-muted", dot: "bg-subtle" },
  rejected: { label: "Declined", chip: "bg-danger-soft text-danger", dot: "bg-danger" },
};

export function BookingStatusChip({ status }: { status: BookingStatus }) {
  const style = bookingStatusStyles[status];

  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium",
        style.chip
      )}
    >
      <span className={clsx("size-1.5 rounded-full", style.dot)} aria-hidden />
      {style.label}
    </span>
  );
}