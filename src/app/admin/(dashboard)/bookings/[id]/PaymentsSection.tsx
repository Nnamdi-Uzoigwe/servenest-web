import Link from "next/link";
import {
  FLAG_TEXT,
  PaymentStatusChip,
  howPaid,
} from "@/components/payments/PaymentStatusChip";
import { formatDateTime } from "@/lib/format";
import { formatKobo } from "@/lib/kobo";
import { listPayments } from "@/lib/payments";
import type { PaymentItem } from "@/lib/types";

// The booking's payments, in the side panel. It shows nothing when there is nothing to show.
export async function PaymentsSection({ reference }: { reference: string }) {
  let items: PaymentItem[];

  try {
    const list = await listPayments({ q: reference, limit: 20 });
    // Attempts that were never finished are only noise here
    items = list.items.filter(
      (p) => p.bookingReference === reference && p.status !== "pending" && p.status !== "abandoned"
    );
  } catch {
    return null;
  }

  if (items.length === 0) return null;

  return (
    <section aria-labelledby="booking-payments-title" className="rounded-sheet border border-line bg-white p-6">
      <h2 id="booking-payments-title" className="text-lg font-semibold text-ink">
        Payments
      </h2>

      <ul className="mt-4 divide-y divide-line">
        {items.map((payment) => (
          <li key={payment._id} className="py-4 first:pt-0 last:pb-0">
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold text-ink">{formatKobo(payment.amount)}</p>
              <PaymentStatusChip status={payment.status} />
            </div>
            <p className="mt-1 text-sm text-muted">
              {howPaid(payment.method, payment.channel)}, {formatDateTime(payment.paidAt ?? payment.createdAt)}
            </p>

            {payment.refundedAmount > 0 ? (
              <p className="text-sm text-body">
                {payment.refundedAmount >= payment.amount
                  ? "Refunded in full"
                  : `Refunded ${formatKobo(payment.refundedAmount)}`}
              </p>
            ) : null}

            {payment.flag ? (
              <p className="mt-1 text-sm font-medium text-warning">
                {FLAG_TEXT[payment.flag] ?? "Needs a look."}
              </p>
            ) : null}

            <Link
              href={`/admin/payments/${payment.reference}`}
              className="mt-2 inline-block text-sm font-semibold text-ink underline underline-offset-4"
            >
              {payment.status === "paid" ? "View payment or refund" : "View payment"}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}