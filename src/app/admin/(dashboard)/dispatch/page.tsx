import type { Metadata } from "next";
import clsx from "clsx";
import Link from "next/link";
import { ChevronLeft, Search } from "lucide-react";
import { AssignedPanel } from "@/app/admin/(dashboard)/dispatch/AssignedPanel";
import { AssignmentLog } from "@/app/admin/(dashboard)/dispatch/AssignmentLog";
import { CandidateList } from "@/app/admin/(dashboard)/dispatch/CandidateList";
import {
  BookingStatusChip,
  bookingStatusStyles,
} from "@/components/bookings/BookingStatusChip";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { ApiError } from "@/lib/api";
import { messageFor } from "@/lib/api-errors";
import { getAdminBooking, getBookingStats, listAdminBookings } from "@/lib/bookings";
import { getCandidates } from "@/lib/dispatch";
import { formatDateTime } from "@/lib/format";
import { formatDate, formatDateLong, relativeDay, windowLabel } from "@/lib/lagos-time";
import { requireUser } from "@/lib/session";
import type {
  AdminBookingDetail,
  AdminBookingList,
  AdminBookingListItem,
  BookingStats,
  CandidatesResponse,
} from "@/lib/types";

export const metadata: Metadata = { title: "Dispatch" };

const REF = /^(SN-\d{6,}|[a-f0-9]{24})$/i;

type Tab = "queue" | "assigned";

type Selected =
  | { kind: "missing" }
  | { kind: "error"; message: string }
  | {
      kind: "ok";
      booking: AdminBookingDetail;
      candidates: CandidatesResponse | null;
      candidatesError: string;
    };

function pick(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function loadSelected(ref: string, search?: string): Promise<Selected> {
  let booking: AdminBookingDetail;

  try {
    booking = await getAdminBooking(ref);
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) {
      return { kind: "missing" };
    }
    return { kind: "error", message: messageFor(err) };
  }

  // Only jobs waiting for a technician, or already assigned, have technicians to choose from
  if (booking.status !== "confirmed" && booking.status !== "assigned") {
    return { kind: "ok", booking, candidates: null, candidatesError: "" };
  }

  try {
    return { kind: "ok", booking, candidates: await getCandidates(ref, search), candidatesError: "" };
  } catch (err) {
    return { kind: "ok", booking, candidates: null, candidatesError: messageFor(err) };
  }
}

function QueueRow({
  item,
  tab,
  active,
}: {
  item: AdminBookingListItem;
  tab: Tab;
  active: boolean;
}) {
  const day = relativeDay(item.preferredDate);

  return (
    <li>
      <Link
        href={`/admin/dispatch?tab=${tab}&booking=${item.reference}`}
        aria-current={active ? "true" : undefined}
        className={clsx(
          "block border-l-4 px-4 py-4 transition-colors hover:bg-paper",
          active ? "border-ink bg-paper" : "border-transparent"
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold text-ink">{item.reference}</p>
          <span
            className={clsx(
              "rounded-full px-2.5 py-0.5 text-xs font-medium",
              day === "Overdue"
                ? "bg-danger-soft text-danger"
                : day
                  ? "bg-warning-soft text-warning"
                  : "bg-field text-muted"
            )}
          >
            {day ?? formatDate(item.preferredDate)}
          </span>
        </div>

        <p className="mt-0.5 truncate text-sm text-body">{item.serviceSnapshot.name}</p>
        <p className="truncate text-sm text-muted">
          {windowLabel(item.preferredWindow)}, {item.address.city}, {item.address.state}
        </p>
        {item.technician?.user ? (
          <p className="mt-1 truncate text-sm font-medium text-ink">With {item.technician.user.fullName}</p>
        ) : null}
        {item.jobIssueOpen ? (
          <p className="mt-1 text-sm font-medium text-warning">Problem flagged</p>
        ) : null}
      </Link>
    </li>
  );
}

function JobTicket({ booking }: { booking: AdminBookingDetail }) {
  const day = relativeDay(booking.preferredDate);

  return (
    <section aria-label="The job" className="rounded-panel border border-line bg-paper p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href={`/admin/bookings/${booking.reference}`}
            className="text-sm font-semibold text-ink underline underline-offset-4"
          >
            {booking.reference}
          </Link>
          <h2 className="mt-1 text-xl font-semibold text-ink">{booking.serviceSnapshot.name}</h2>
          <p className="text-sm text-muted">{booking.serviceSnapshot.categoryName}</p>
        </div>
        <BookingStatusChip status={booking.status} />
      </div>

      <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted">When</dt>
          <dd className="text-body">
            {day ? `${day}, ` : ""}
            {formatDateLong(booking.preferredDate)}
            <span className="block text-muted">{windowLabel(booking.preferredWindow)} window</span>
          </dd>
        </div>
        <div>
          <dt className="text-muted">Where</dt>
          <dd className="text-body">
            {booking.address.street}
            <span className="block text-muted">
              {booking.address.city}, {booking.address.state}
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-muted">Customer</dt>
          <dd className="text-body">{booking.customer.fullName}</dd>
        </div>
        <div>
          <dt className="text-muted">Contact</dt>
          <dd>
            <a href={`tel:${booking.contactPhone}`} className="text-ink underline underline-offset-4">
              {booking.contactPhone}
            </a>
          </dd>
        </div>
      </dl>

      <p className="mt-4 line-clamp-3 text-sm text-body">{booking.description}</p>
      {booking.photos.length > 0 ? (
        <p className="mt-1 text-xs text-subtle">
          {booking.photos.length} {booking.photos.length === 1 ? "photo" : "photos"} on the booking page
        </p>
      ) : null}
    </section>
  );
}

function SearchForm({ tab, reference, q }: { tab: Tab; reference: string; q?: string }) {
  return (
    <form action="/admin/dispatch" method="get" className="flex gap-2">
      <input type="hidden" name="tab" value={tab} />
      <input type="hidden" name="booking" value={reference} />

      <label htmlFor="technician-search" className="sr-only">
        Search technicians by name
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle"
          aria-hidden
        />
        <input
          id="technician-search"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Search by name"
          className="h-10 w-52 rounded-control border-2 border-transparent bg-field pl-9 pr-3 text-sm outline-none placeholder:text-subtle focus:border-ink focus:bg-white"
        />
      </div>
      <button type="submit" className={buttonClasses({ size: "sm" })}>
        Search
      </button>
      {q ? (
        <Link
          href={`/admin/dispatch?tab=${tab}&booking=${reference}`}
          className="self-center text-sm font-medium text-ink underline underline-offset-4"
        >
          Clear
        </Link>
      ) : null}
    </form>
  );
}

function DetailPane({
  selected,
  tab,
  reference,
  q,
}: {
  selected: Selected;
  tab: Tab;
  reference: string;
  q?: string;
}) {
  if (selected.kind === "missing") {
    return <Notice>We could not find that booking.</Notice>;
  }
  if (selected.kind === "error") {
    return <Notice>{selected.message}</Notice>;
  }

  const { booking, candidates, candidatesError } = selected;
  const tech = booking.technician;
  const techUser = tech?.user;
  const dispatchable = booking.status === "confirmed" || booking.status === "assigned";

  return (
    <div className="space-y-8">
      <Link
        href={`/admin/dispatch?tab=${tab}`}
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink lg:hidden"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to the list
      </Link>

      <JobTicket booking={booking} />

      {booking.status === "confirmed" ? (
        <section aria-labelledby="choose-title">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="choose-title" className="text-xl font-semibold text-ink">
                Choose a technician
              </h2>
              <p className="text-sm text-muted">
                Best match first. A technician who already has this window cannot be assigned.
              </p>
            </div>
            <SearchForm tab={tab} reference={reference} q={q} />
          </div>

          <div className="mt-5">
            {candidates ? (
              <CandidateList reference={booking.reference} data={candidates} mode="assign" />
            ) : (
              <Notice>{candidatesError || "We could not load technicians. Refresh the page."}</Notice>
            )}
          </div>
        </section>
      ) : null}

      {booking.status === "assigned" && techUser ? (
        <>
          <AssignedPanel
            reference={booking.reference}
            name={techUser.fullName}
            phone={techUser.phone}
            avatarUrl={techUser.avatar?.url}
            meta={`${tech?.yearsOfExperience ?? 0} years of experience, ${
              tech?.completedJobsCount ?? 0
            } jobs done`}
            assignedLine={
              booking.assignedAt ? `Assigned ${formatDateTime(booking.assignedAt)}` : "Assigned"
            }
          />

          <section aria-labelledby="reassign-title">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="reassign-title" className="text-xl font-semibold text-ink">
                  Move it to someone else
                </h2>
                <p className="text-sm text-muted">
                  The customer is told their technician changed. You will be asked for a reason.
                </p>
              </div>
              <SearchForm tab={tab} reference={reference} q={q} />
            </div>

            <div className="mt-5">
              {candidates ? (
                <CandidateList reference={booking.reference} data={candidates} mode="reassign" />
              ) : (
                <Notice>{candidatesError || "We could not load technicians. Refresh the page."}</Notice>
              )}
            </div>
          </section>
        </>
      ) : null}

      {!dispatchable ? (
        <div className="space-y-3">
          <Notice tone="info">
            This booking is {bookingStatusStyles[booking.status].label.toLowerCase()}, so it is not in
            dispatch right now.
          </Notice>
          <Link
            href={`/admin/bookings/${booking.reference}`}
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Open the booking
          </Link>
        </div>
      ) : null}

      {booking.assignmentHistory && booking.assignmentHistory.length > 0 ? (
        <section aria-labelledby="log-title" className="border-t border-line pt-6">
          <h2 id="log-title" className="text-xl font-semibold text-ink">
            Assignment log
          </h2>
          <p className="text-sm text-muted">Staff only. The customer does not see reasons or names here.</p>
          <div className="mt-4">
            <AssignmentLog events={booking.assignmentHistory} />
          </div>
        </section>
      ) : null}
    </div>
  );
}

export default async function DispatchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const sp = await searchParams;

  const tab: Tab = pick(sp.tab) === "assigned" ? "assigned" : "queue";
  const rawRef = pick(sp.booking);
  const explicitRef = rawRef && REF.test(rawRef) ? rawRef : undefined;
  const q = pick(sp.q)?.trim().slice(0, 100) || undefined;

  let stats: BookingStats | null = null;
  let list: AdminBookingList | null = null;
  let error = "";

  try {
    [stats, list] = await Promise.all([
      getBookingStats(),
      listAdminBookings({
        status: tab === "queue" ? "confirmed" : "assigned",
        sort: "scheduled",
        limit: 50,
      }),
    ]);
  } catch (err) {
    error = messageFor(err);
  }

  const items = list?.items ?? [];
  // With nothing chosen, the first job in the list is shown on a wide screen
  const selectedRef = explicitRef ?? items[0]?.reference;
  const selected = selectedRef ? await loadSelected(selectedRef, q) : null;

  const tabs: { key: Tab; label: string; count: number }[] = stats
    ? [
        { key: "queue", label: "Needs a technician", count: stats.confirmed },
        { key: "assigned", label: "Assigned", count: stats.assigned },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader title="Dispatch" description="Match confirmed jobs with technicians who are free." />

      {error ? <Notice>{error}</Notice> : null}

      {stats && list ? (
        <div className="grid gap-8 lg:grid-cols-[22rem_minmax(0,1fr)]">
          {/* On a phone the list comes first, then the job once one is chosen */}
          <div className={clsx(explicitRef ? "hidden lg:block" : "block")}>
            <nav aria-label="Dispatch lists" className="flex gap-1 border-b border-line">
              {tabs.map((t) => (
                <Link
                  key={t.key}
                  href={`/admin/dispatch?tab=${t.key}`}
                  aria-current={t.key === tab ? "page" : undefined}
                  className={clsx(
                    "-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-3 pb-3 text-sm font-medium transition-colors",
                    t.key === tab
                      ? "border-ink text-ink"
                      : "border-transparent text-muted hover:text-ink"
                  )}
                >
                  {t.label}
                  <span
                    className={clsx(
                      "rounded-full px-2 py-0.5 text-xs",
                      t.key === tab ? "bg-ink text-champagne" : "bg-field text-muted"
                    )}
                  >
                    {t.count}
                  </span>
                </Link>
              ))}
            </nav>

            {items.length > 0 ? (
              <ul className="mt-4 divide-y divide-line overflow-hidden rounded-panel border border-line bg-white">
                {items.map((item) => (
                  <QueueRow
                    key={item._id}
                    item={item}
                    tab={tab}
                    active={item.reference === selectedRef}
                  />
                ))}
              </ul>
            ) : (
              <div className="mt-4 rounded-panel border border-line px-5 py-10">
                <p className="font-semibold text-ink">
                  {tab === "queue" ? "Nothing is waiting for a technician" : "No assigned jobs"}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {tab === "queue"
                    ? "Bookings appear here once they are confirmed. An administrator can confirm a booking that was paid another way from its page."
                    : "Jobs you assign appear here until the technician starts them."}
                </p>
              </div>
            )}
          </div>

          <div className={clsx(explicitRef ? "block" : "hidden lg:block")}>
            {selected && selectedRef ? (
              <DetailPane selected={selected} tab={tab} reference={selectedRef} q={q} />
            ) : (
              <div className="rounded-panel border border-line px-6 py-14">
                <p className="font-semibold text-ink">Pick a job to see who can take it</p>
                <p className="mt-1 max-w-md text-sm text-muted">
                  Choose a job from the list. Technicians who are free and a good match appear first.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}