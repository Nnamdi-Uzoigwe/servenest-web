import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { BookingActions } from "@/app/admin/(dashboard)/bookings/[id]/BookingActions";
import { BookingHistory } from "@/app/admin/(dashboard)/bookings/[id]/BookingHistory";
import type { QuotePrefill } from "@/app/admin/(dashboard)/bookings/[id]/QuoteBuilder";
import { ConfirmManuallyPanel } from "@/app/admin/(dashboard)/bookings/[id]/ConfirmManuallyPanel";
import { QuotesSection } from "@/app/admin/(dashboard)/bookings/[id]/QuotesSection";
import { JobSection } from "@/app/admin/(dashboard)/bookings/[id]/JobSection";
import { PaymentsSection } from "@/app/admin/(dashboard)/bookings/[id]/PaymentsSection";
import {
  DocumentGallery,
  type GalleryDocument,
} from "@/app/admin/(dashboard)/technicians/[id]/DocumentGallery";
import { BookingStatusChip } from "@/components/bookings/BookingStatusChip";
import { Notice } from "@/components/ui/Notice";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { ApiError } from "@/lib/api";
import { messageFor } from "@/lib/api-errors";
import { getAdminBooking, listBookingQuotes } from "@/lib/bookings";
import { formatDateTime } from "@/lib/format";
import { addDays, formatDateLong, lagosToday, windowLabel } from "@/lib/lagos-time";
import { formatDuration, formatNaira, koboToInput } from "@/lib/money";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Booking" };

async function load(idOrRef: string) {
  try {
    const [booking, quotes] = await Promise.all([
      getAdminBooking(idOrRef),
      // The quotes are important, but if they fail the rest of the page still works
      listBookingQuotes(idOrRef).catch(() => null),
    ]);
    return { booking, quotes } as const;
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    return { error: messageFor(err) } as const;
  }
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-line py-4 first:border-t-0 first:pt-0 sm:grid-cols-[11rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-body">{children}</dd>
    </div>
  );
}

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const result = await load(id);

  if ("error" in result) {
    return (
      <div className="space-y-4">
        <Notice>{result.error}</Notice>
        <Link href="/admin/bookings" className="text-sm font-medium text-ink underline underline-offset-4">
          Back to bookings
        </Link>
      </div>
    );
  }

  const { booking, quotes } = result;
  const { address, customer, serviceSnapshot: service } = booking;

  const photos: GalleryDocument[] = booking.photos.map((photo, i) => ({
    id: photo.publicId,
    url: photo.url,
    label: `Photo ${i + 1}`,
    name: `Photo ${i + 1} of the problem`,
    uploaded: formatDateTime(booking.createdAt),
  }));

  const reason =
    booking.status === "rejected"
      ? booking.rejectionReason
      : booking.status === "cancelled"
        ? booking.cancellation?.reason
        : undefined;

  const reasonBy =
    booking.status === "cancelled" && booking.cancellation
      ? booking.cancellation.by === "customer"
        ? "the customer"
        : "staff"
      : undefined;

  // A first quote starts from the service. A revised one starts from the previous version.
  const latest = quotes?.[0];
  const quotePrefill: QuotePrefill = latest
    ? {
        items: latest.items.map((item) => ({
          label: item.label,
          quantity: String(item.quantity),
          price: koboToInput(item.unitPrice),
        })),
        discount: latest.discount > 0 ? koboToInput(latest.discount) : "",
        notes: latest.notes,
        validDays: 3,
      }
    : {
        items: [{ label: service.name, quantity: "1", price: koboToInput(service.startingPrice) }],
        discount: "",
        notes: "",
        validDays: 3,
      };

  const today = lagosToday();

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/bookings"
          className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
        >
          <ChevronLeft className="size-4" aria-hidden />
          Bookings
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-ink">{booking.reference}</h1>
          <BookingStatusChip status={booking.status} />
        </div>
        <p className="mt-1 text-muted">
          {service.name}, requested {formatDateTime(booking.createdAt)}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-10">
          <section aria-labelledby="problem-title" className="border-t border-line pt-6">
            <h2 id="problem-title" className="text-xl font-semibold text-ink">
              The problem
            </h2>
            <p className="mt-3 max-w-2xl whitespace-pre-wrap text-body">{booking.description}</p>

            {photos.length > 0 ? (
              <div className="mt-5">
                <DocumentGallery documents={photos} />
              </div>
            ) : (
              <p className="mt-3 text-sm text-subtle">The customer did not add photos.</p>
            )}
          </section>

          <section aria-labelledby="job-title" className="border-t border-line pt-6">
            <h2 id="job-title" className="text-xl font-semibold text-ink">
              The job
            </h2>

            <dl className="mt-4">
              <Row label="Service">
                {service.name}
                <span className="block text-sm text-muted">{service.categoryName}</span>
              </Row>
              <Row label="When">
                {formatDateLong(booking.preferredDate)}
                <span className="block text-sm text-muted">
                  {windowLabel(booking.preferredWindow)} window
                </span>
              </Row>
              <Row label="Where">
                {address.street}
                {address.landmark ? (
                  <span className="block text-sm text-muted">{address.landmark}</span>
                ) : null}
                <span className="block text-sm text-muted">
                  {address.city}, {address.state}
                  {address.label ? ` (${address.label})` : ""}
                </span>
              </Row>
              <Row label="Contact phone">
                <a href={`tel:${booking.contactPhone}`} className="text-ink underline underline-offset-4">
                  {booking.contactPhone}
                </a>
              </Row>
              <Row label="Starting price">
                {formatNaira(service.startingPrice)}
                <span className="block text-sm text-muted">
                  About {formatDuration(service.estimatedDurationMinutes)}. The final price is set in the quote.
                </span>
              </Row>
            </dl>
          </section>

                    <section aria-labelledby="technician-title" className="border-t border-line pt-6">
            <h2 id="technician-title" className="text-xl font-semibold text-ink">
              Technician
            </h2>

            {booking.technician?.user ? (
              <div className="mt-4">
                <div className="flex items-center gap-4">
                  <UserAvatar
                    name={booking.technician.user.fullName}
                    url={booking.technician.user.avatar?.url}
                    size={56}
                  />
                  <div>
                    <p className="font-semibold text-ink">{booking.technician.user.fullName}</p>
                    {booking.technician.user.phone ? (
                      <a
                        href={`tel:${booking.technician.user.phone}`}
                        className="text-sm text-ink underline underline-offset-4"
                      >
                        {booking.technician.user.phone}
                      </a>
                    ) : null}
                    {booking.assignedAt ? (
                      <p className="text-sm text-subtle">
                        Assigned {formatDateTime(booking.assignedAt)}
                      </p>
                    ) : null}
                  </div>
                </div>
                <Link
                  href={`/admin/dispatch?tab=assigned&booking=${booking.reference}`}
                  className="mt-4 inline-block text-sm font-semibold text-ink underline underline-offset-4"
                >
                  Change or remove in Dispatch
                </Link>
              </div>
            ) : booking.status === "confirmed" ? (
              <div className="mt-4 space-y-3">
                <Notice tone="info">This booking is confirmed and waiting for a technician.</Notice>
                <Link
                  href={`/admin/dispatch?tab=queue&booking=${booking.reference}`}
                  className="inline-block text-sm font-semibold text-ink underline underline-offset-4"
                >
                  Assign a technician in Dispatch
                </Link>
              </div>
            ) : (
              <p className="mt-3 text-muted">No technician is assigned yet.</p>
            )}
          </section>
          
          {booking.job ? (
            <JobSection reference={booking.reference} job={booking.job} assignedAt={booking.assignedAt} />
          ) : null}

          <section aria-labelledby="quotes-title" className="border-t border-line pt-6">
            <h2 id="quotes-title" className="text-xl font-semibold text-ink">
              Quotes
            </h2>

            {quotes ? (
              <QuotesSection quotes={quotes} />
            ) : (
              <div className="mt-4">
                <Notice>The quotes could not be loaded. Refresh the page to try again.</Notice>
              </div>
            )}
          </section>

          <section aria-labelledby="customer-title" className="border-t border-line pt-6">
            <h2 id="customer-title" className="text-xl font-semibold text-ink">
              Customer
            </h2>

            <div className="mt-4 flex items-center gap-4">
              <UserAvatar name={customer.fullName} url={customer.avatar?.url} size={56} />
              <div>
                <p className="font-semibold text-ink">{customer.fullName}</p>
                <p className="text-sm text-muted">{customer.email}</p>
                {customer.phone ? <p className="text-sm text-muted">{customer.phone}</p> : null}
                {customer.status === "suspended" ? (
                  <p className="mt-1 text-sm text-danger">This account is suspended.</p>
                ) : null}
              </div>
            </div>
          </section>

          <section aria-labelledby="history-title" className="border-t border-line pt-6">
            <h2 id="history-title" className="text-xl font-semibold text-ink">
              History
            </h2>
            <div className="mt-4">
              <BookingHistory events={booking.statusHistory} />
            </div>
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <BookingActions
            reference={booking.reference}
            status={booking.status}
            reason={reason}
            reasonBy={reasonBy}
            currentDate={booking.preferredDate}
            currentWindow={booking.preferredWindow}
            minDate={today}
            maxDate={addDays(today, 60)}
            quotePrefill={quotePrefill}
            quoteBasedOnVersion={latest?.version}
          />

          {booking.status === "awaiting_payment" ? (
            <ConfirmManuallyPanel reference={booking.reference} canConfirm={user.role === "admin"} />
          ) : null}

          <PaymentsSection reference={booking.reference} />
        </aside>
      </div>
    </div>
  );
}