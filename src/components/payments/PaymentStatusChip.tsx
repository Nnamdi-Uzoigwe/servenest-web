import clsx from "clsx";
import type { PaymentStatus, RefundStatus } from "@/lib/types";

// Tailwind needs full class names written out, so each status lists its own
const PAYMENT: Record<PaymentStatus, { label: string; chip: string; dot: string }> = {
  paid: { label: "Paid", chip: "bg-success-soft text-success", dot: "bg-success" },
  pending: { label: "Waiting", chip: "bg-warning-soft text-warning", dot: "bg-warning" },
  abandoned: { label: "Not completed", chip: "bg-field text-muted", dot: "bg-subtle" },
  failed: { label: "Failed", chip: "bg-danger-soft text-danger", dot: "bg-danger" },
};

const REFUND: Record<RefundStatus, { label: string; chip: string; dot: string }> = {
  requested: { label: "Sending", chip: "bg-warning-soft text-warning", dot: "bg-warning" },
  unconfirmed: { label: "Not confirmed", chip: "bg-warning-soft text-warning", dot: "bg-warning" },
  pending: { label: "Pending", chip: "bg-warning-soft text-warning", dot: "bg-warning" },
  processing: { label: "Processing", chip: "bg-warning-soft text-warning", dot: "bg-warning" },
  needs_attention: { label: "Needs attention", chip: "bg-danger-soft text-danger", dot: "bg-danger" },
  processed: { label: "Refunded", chip: "bg-success-soft text-success", dot: "bg-success" },
  failed: { label: "Failed", chip: "bg-danger-soft text-danger", dot: "bg-danger" },
};

function Chip({ label, chip, dot }: { label: string; chip: string; dot: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium",
        chip
      )}
    >
      <span className={clsx("size-1.5 rounded-full", dot)} aria-hidden />
      {label}
    </span>
  );
}

export const PaymentStatusChip = ({ status }: { status: PaymentStatus }) => <Chip {...PAYMENT[status]} />;
export const RefundStatusChip = ({ status }: { status: RefundStatus }) => <Chip {...REFUND[status]} />;

// Why a payment is waiting for a person
export const FLAG_TEXT: Record<string, string> = {
  booking_was_not_awaiting_payment:
    "This was paid after the booking was already paid for or cancelled. It probably needs a refund.",
  amount_mismatch: "The amount Paystack reports does not match what we asked for. Nothing was confirmed.",
  cancelled_after_assignment:
    "The booking was cancelled after a technician was assigned, so no refund was sent automatically. Decide whether to refund.",
  offline_payment_cancelled:
    "The booking was cancelled after an offline payment. Return the money yourself, then record the refund here.",
  auto_refund_failed: "The automatic refund after a cancellation failed. Refund it from this page.",
  refund_unconfirmed:
    "A refund was sent, but Paystack did not confirm it. Check it on the Paystack dashboard, or use Check with Paystack.",
  refund_needs_attention:
    "Paystack needs the customer's bank details to finish a refund. Handle it on the Paystack dashboard.",
  refund_failed: "A refund failed at Paystack. Look at the refunds below.",
};

export const CHANNEL_TEXT: Record<string, string> = {
  card: "Card",
  bank: "Bank",
  bank_transfer: "Bank transfer",
  ussd: "USSD",
  qr: "QR code",
  mobile_money: "Mobile money",
};

export function howPaid(method: "paystack" | "offline", channel?: string): string {
  if (method === "offline") return "Recorded by staff";
  return channel ? (CHANNEL_TEXT[channel] ?? "Paystack") : "Paystack";
}