import clsx from "clsx";
import type { QuoteStatus } from "@/lib/types";

const STYLES: Record<QuoteStatus, { label: string; chip: string }> = {
  sent: { label: "Waiting for reply", chip: "bg-champagne text-ink" },
  accepted: { label: "Accepted", chip: "bg-success-soft text-success" },
  declined: { label: "Declined", chip: "bg-danger-soft text-danger" },
  expired: { label: "Expired", chip: "bg-field text-muted" },
  withdrawn: { label: "Withdrawn", chip: "bg-field text-muted" },
};

interface QuoteStatusChipProps {
  status: QuoteStatus;
  // A quote that ran out but has not been closed yet reads as expired
  expired?: boolean;
}

export function QuoteStatusChip({ status, expired }: QuoteStatusChipProps) {
  const style = STYLES[status === "sent" && expired ? "expired" : status];

  return (
    <span
      className={clsx(
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium",
        style.chip
      )}
    >
      {style.label}
    </span>
  );
}