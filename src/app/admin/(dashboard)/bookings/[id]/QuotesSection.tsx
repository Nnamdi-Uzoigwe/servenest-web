import { QuoteStatusChip } from "@/components/bookings/QuoteStatusChip";
import { formatDateTime } from "@/lib/format";
import { formatDateLong } from "@/lib/lagos-time";
import { formatNaira } from "@/lib/money";
import type { AdminQuote } from "@/lib/types";

function Outcome({ quote }: { quote: AdminQuote }) {
  const responded = quote.respondedAt ? formatDateTime(quote.respondedAt) : "";

  if (quote.status === "accepted") {
    return <p className="text-sm text-success">Accepted by the customer on {responded}.</p>;
  }

  if (quote.status === "declined") {
    return (
      <div>
        <p className="text-sm text-danger">Declined by the customer on {responded}.</p>
        {quote.declineReason ? (
          <blockquote className="mt-2 border-l-2 border-champagne-deep pl-3 text-sm text-body">
            <span className="block text-xs text-muted">Customer&apos;s reason</span>
            {quote.declineReason}
          </blockquote>
        ) : null}
      </div>
    );
  }

  if (quote.status === "withdrawn") {
    return (
      <div>
        <p className="text-sm text-muted">
          Withdrawn{quote.withdrawnBy ? ` by ${quote.withdrawnBy.fullName}` : ""} on {responded}.
        </p>
        {quote.withdrawnReason ? (
          <blockquote className="mt-2 border-l-2 border-champagne-deep pl-3 text-sm text-body">
            <span className="block text-xs text-muted">Internal reason, the customer does not see this</span>
            {quote.withdrawnReason}
          </blockquote>
        ) : null}
      </div>
    );
  }

  if (quote.status === "expired" || (quote.status === "sent" && quote.isExpired)) {
    return (
      <p className="text-sm text-muted">
        Expired at the end of {formatDateLong(quote.validUntil)}. The booking is waiting for a new quote.
      </p>
    );
  }

  return null;
}

export function QuotesSection({ quotes }: { quotes: AdminQuote[] }) {
  if (quotes.length === 0) {
    return <p className="mt-3 text-muted">No quote has been sent yet.</p>;
  }

  return (
    <div className="mt-4 space-y-4">
      {quotes.map((quote, index) => (
        <details
          key={quote._id}
          open={index === 0}
          className="rounded-panel border border-line bg-white"
        >
          <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 [&::-webkit-details-marker]:hidden">
            <span className="font-semibold text-ink">Version {quote.version}</span>
            <QuoteStatusChip status={quote.status} expired={quote.isExpired} />
            <span className="ml-auto text-lg font-bold text-ink">{formatNaira(quote.total)}</span>
          </summary>

          <div className="space-y-4 border-t border-line px-5 py-4">
            <p className="text-sm text-muted">
              Sent by {quote.createdBy?.fullName ?? "staff"} ({quote.createdByRole}) on{" "}
              {formatDateTime(quote.createdAt)}. Valid until {formatDateLong(quote.validUntil)}.
            </p>

            <table className="w-full text-sm">
              <caption className="sr-only">Items in version {quote.version}</caption>
              <thead className="text-left text-xs text-muted">
                <tr>
                  <th className="pb-2 font-medium">Item</th>
                  <th className="pb-2 text-right font-medium">Qty</th>
                  <th className="pb-2 text-right font-medium">Unit price</th>
                  <th className="pb-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {quote.items.map((item, i) => (
                  <tr key={`${item.label}-${i}`}>
                    <td className="py-2 pr-3 text-body">{item.label}</td>
                    <td className="py-2 text-right text-muted">{item.quantity}</td>
                    <td className="py-2 text-right text-muted">{formatNaira(item.unitPrice)}</td>
                    <td className="py-2 text-right font-medium text-body">{formatNaira(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-line">
                {quote.discount > 0 ? (
                  <>
                    <tr>
                      <td colSpan={3} className="pt-3 text-right text-muted">
                        Items total
                      </td>
                      <td className="pt-3 text-right text-body">{formatNaira(quote.subtotal)}</td>
                    </tr>
                    <tr>
                      <td colSpan={3} className="pt-1 text-right text-muted">
                        Discount
                      </td>
                      <td className="pt-1 text-right text-body">-{formatNaira(quote.discount)}</td>
                    </tr>
                  </>
                ) : null}
                <tr>
                  <td colSpan={3} className="pt-2 text-right font-semibold text-ink">
                    Total
                  </td>
                  <td className="pt-2 text-right font-bold text-ink">{formatNaira(quote.total)}</td>
                </tr>
              </tfoot>
            </table>

            {quote.notes ? (
              <div>
                <p className="text-xs text-muted">Notes shown to the customer</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-body">{quote.notes}</p>
              </div>
            ) : null}

            <Outcome quote={quote} />
          </div>
        </details>
      ))}
    </div>
  );
}