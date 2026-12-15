import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import {
  RefundPanel,
  SyncRefundButton,
} from "@/app/admin/(dashboard)/payments/[reference]/RefundPanel";
import {
  FLAG_TEXT,
  PaymentStatusChip,
  RefundStatusChip,
  howPaid,
} from "@/components/payments/PaymentStatusChip";
import { Notice } from "@/components/ui/Notice";
import { ApiError } from "@/lib/api";
import { messageFor } from "@/lib/api-errors";
import { formatDateTime } from "@/lib/format";
import { formatKobo } from "@/lib/kobo";
import { getPayment } from "@/lib/payments";
import { requireUser } from "@/lib/session";
import type { PaymentDetail } from "@/lib/types";

export const metadata: Metadata = { title: "Payment" };

const OPEN_REFUND = ["requested", "unconfirmed", "pending", "processing", "needs_attention"];

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-line py-4 first:border-t-0 first:pt-0 sm:grid-cols-[11rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-body">{children}</dd>
    </div>
  );
}

const prettify = (type: string) => type.replace(/_/g, " ");

export default async function PaymentPage({ params }: { params: Promise<{ reference: string }> }) {
  const user = await requireUser();
  const { reference } = await params;

  let payment: PaymentDetail;
  try {
    payment = await getPayment(reference);
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();

    return (
      <div className="space-y-4">
        <Notice>{messageFor(err)}</Notice>
        <Link href="/admin/payments" className="text-sm font-medium text-ink underline underline-offset-4">
          Back to payments
        </Link>
      </div>
    );
  }

  const remaining = payment.amount - payment.refundedAmount;
  const offline = payment.method === "offline";
  const canRefund = user.role === "admin" && payment.status === "paid" && remaining > 0;
  const commission = Math.round((payment.amount * payment.commissionPercent) / 100);

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/payments"
          className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
        >
          <ChevronLeft className="size-4" aria-hidden />
          Payments
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-ink">{formatKobo(payment.amount)}</h1>
          <PaymentStatusChip status={payment.status} />
        </div>
        <p className="mt-1 text-muted">{payment.reference}</p>
      </div>

      {payment.flag ? (
        <Notice tone="warning">{FLAG_TEXT[payment.flag] ?? "This payment needs a look."}</Notice>
      ) : null}

      <section aria-labelledby="summary-title" className="border-t border-line pt-6">
        <h2 id="summary-title" className="text-xl font-semibold text-ink">
          Details
        </h2>

        <dl className="mt-4">
          <Row label="Booking">
            <Link
              href={`/admin/bookings/${payment.bookingReference}`}
              className="font-medium text-ink underline underline-offset-4"
            >
              {payment.bookingReference}
            </Link>
          </Row>
          <Row label="Customer">
            {payment.customer ? `${payment.customer.fullName}, ${payment.customer.email}` : "Unknown"}
          </Row>
          <Row label="How it was paid">{howPaid(payment.method, payment.channel)}</Row>
          <Row label="Paid on">{payment.paidAt ? formatDateTime(payment.paidAt) : "Not paid"}</Row>
          <Row label="ServeNest keeps">
            {payment.commissionPercent}% ({formatKobo(commission)}), recorded when the customer paid
          </Row>
          {payment.paystack?.fees !== undefined ? (
            <Row label="Paystack fee">{formatKobo(payment.paystack.fees)}</Row>
          ) : null}
          {payment.paystack?.gatewayResponse ? (
            <Row label="Paystack said">{payment.paystack.gatewayResponse}</Row>
          ) : null}
          {payment.offline ? (
            <Row label="Recorded by">
              {payment.offline.by?.fullName ?? "Staff"}
              <span className="block text-sm text-muted">{payment.offline.reason}</span>
            </Row>
          ) : null}
          <Row label="Refunded">
            {payment.refundedAmount > 0
              ? `${formatKobo(payment.refundedAmount)} of ${formatKobo(payment.amount)}`
              : "Nothing"}
          </Row>
        </dl>
      </section>

      <section aria-labelledby="refunds-title" className="border-t border-line pt-6">
        <h2 id="refunds-title" className="text-xl font-semibold text-ink">
          Refunds
        </h2>

        {payment.refunds.length > 0 ? (
          <ul className="mt-4 space-y-3">
            {payment.refunds.map((refund) => (
              <li key={refund._id} className="rounded-control border border-line p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-semibold text-ink">{formatKobo(refund.amount)}</p>
                  <RefundStatusChip status={refund.status} />
                </div>

                <p className="mt-1 text-sm text-muted">
                  {refund.kind === "cancellation" ? "Automatic, after a cancellation" : "Decided by staff"}
                  {refund.initiatedBy ? `, ${refund.initiatedBy.fullName}` : ""}
                  {", "}
                  {formatDateTime(refund.createdAt)}
                  {refund.method === "offline" ? ", returned by hand" : ""}
                </p>

                <blockquote className="mt-2 border-l-2 border-champagne-deep pl-3 text-sm text-body">
                  <span className="block text-xs text-muted">Reason, kept internal</span>
                  {refund.reason}
                </blockquote>

                {refund.paystack?.expectedAt && OPEN_REFUND.includes(refund.status) ? (
                  <p className="mt-2 text-xs text-subtle">
                    Expected by {formatDateTime(refund.paystack.expectedAt)}
                  </p>
                ) : null}

                {user.role === "admin" &&
                refund.method === "paystack" &&
                OPEN_REFUND.includes(refund.status) &&
                refund.paystack?.refundId ? (
                  <SyncRefundButton reference={payment.reference} refundId={refund._id} />
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-muted">No refunds on this payment.</p>
        )}

        {canRefund ? (
          <div className="mt-5">
            <RefundPanel reference={payment.reference} remaining={remaining} offline={offline} />
          </div>
        ) : null}

        {user.role !== "admin" && payment.status === "paid" ? (
          <div className="mt-5">
            <Notice tone="info">Only administrators can refund a payment.</Notice>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="events-title" className="border-t border-line pt-6">
        <h2 id="events-title" className="text-xl font-semibold text-ink">
          What happened
        </h2>
        <p className="text-sm text-muted">Staff only.</p>

        <ol className="mt-4 space-y-3">
          {payment.events.map((event, i) => (
            <li key={`${event.at}-${i}`} className="flex flex-wrap gap-x-3 text-sm">
              <span className="w-44 shrink-0 text-subtle">{formatDateTime(event.at)}</span>
              <span className="font-medium capitalize text-ink">{prettify(event.type)}</span>
              {event.note ? <span className="text-muted">{event.note}</span> : null}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}