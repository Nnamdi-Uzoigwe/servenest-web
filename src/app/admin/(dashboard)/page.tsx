import type { Metadata } from "next";
import clsx from "clsx";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { bookingStatusStyles } from "@/components/bookings/BookingStatusChip";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { statusStyles } from "@/components/ui/StatusChip";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { messageFor } from "@/lib/api-errors";
import { getBookingStats, listAdminBookings } from "@/lib/bookings";
import { timeAgo } from "@/lib/format";
import { formatDate, windowLabel } from "@/lib/lagos-time";
import { requireUser } from "@/lib/session";
import { getTechnicianStats, listTechnicians } from "@/lib/technicians";
import type {
  AdminBookingListItem,
  BookingStats,
  TechnicianListItem,
  TechnicianStats,
} from "@/lib/types";

export const metadata: Metadata = { title: "Overview" };

interface BookingData {
  stats: BookingStats | null;
  waiting: AdminBookingListItem[];
  error: string;
}

interface TechnicianData {
  stats: TechnicianStats | null;
  pending: TechnicianListItem[];
  error: string;
}

// Each block loads on its own and returns its result, so one problem does not hide the other
async function loadBookings(): Promise<BookingData> {
  try {
    const [stats, list] = await Promise.all([
      getBookingStats(),
      listAdminBookings({ status: "pending_review", sort: "oldest", limit: 5 }),
    ]);
    return { stats, waiting: list.items, error: "" };
  } catch (err) {
    return { stats: null, waiting: [], error: messageFor(err) };
  }
}

async function loadTechnicians(): Promise<TechnicianData> {
  try {
    const [stats, list] = await Promise.all([
      getTechnicianStats(),
      listTechnicians({ status: "pending", sort: "oldest", limit: 5 }),
    ]);
    return { stats, pending: list.items, error: "" };
  } catch (err) {
    return { stats: null, pending: [], error: messageFor(err) };
  }
}

interface LedgerItem {
  key: string;
  label: string;
  value: number;
  href: string;
  // Tailwind class for the colored dot
  dot?: string;
  // Turns the number amber while something is waiting
  alert?: boolean;
}

function Ledger({ label, items }: { label: string; items: LedgerItem[] }) {
  const odd = items.length % 2 === 1;

  return (
    <section
      aria-label={label}
      className="grid grid-cols-2 gap-px overflow-hidden rounded-panel border border-line bg-line sm:grid-cols-5"
    >
      {items.map((item, i) => (
        <Link
          key={item.key}
          href={item.href}
          className={clsx(
            "bg-white px-5 py-4 transition-colors hover:bg-paper",
            odd && i === items.length - 1 && "col-span-2 sm:col-span-1"
          )}
        >
          <p className="flex items-center gap-2 text-sm text-muted">
            {item.dot ? <span className={clsx("size-2 rounded-full", item.dot)} aria-hidden /> : null}
            {item.label}
          </p>
          <p
            className={clsx(
              "mt-1 text-3xl font-bold tracking-tight",
              item.alert && item.value > 0 ? "text-warning" : "text-ink"
            )}
          >
            {item.value}
          </p>
        </Link>
      ))}
    </section>
  );
}

function Queue({
  id,
  title,
  subtitle,
  viewAllHref,
  empty,
  children,
}: {
  id: string;
  title: string;
  subtitle: string;
  viewAllHref?: string;
  empty: { title: string; text: string };
  children?: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="overflow-hidden rounded-panel border border-line bg-white"
    >
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
        <div>
          <h2 id={id} className="text-lg font-semibold text-ink">
            {title}
          </h2>
          <p className="text-sm text-muted">{subtitle}</p>
        </div>

        {viewAllHref ? (
          <Link href={viewAllHref} className="text-sm font-semibold text-ink underline underline-offset-4">
            View all
          </Link>
        ) : null}
      </div>

      {children ? (
        <ul className="divide-y divide-line">{children}</ul>
      ) : (
        <div className="px-5 py-12">
          <p className="font-semibold text-ink">{empty.title}</p>
          <p className="mt-1 max-w-md text-sm text-muted">{empty.text}</p>
        </div>
      )}
    </section>
  );
}

function BookingRow({ item }: { item: AdminBookingListItem }) {
  return (
    <li>
      <Link
        href={`/admin/bookings/${item.reference}`}
        className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-paper"
      >
        <UserAvatar name={item.customer.fullName} url={item.customer.avatar?.url} size={44} />

        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink">
            {item.reference} <span className="font-normal text-muted">{item.serviceSnapshot.name}</span>
          </p>
          <p className="truncate text-sm text-muted">{item.customer.fullName}</p>
          <p className="truncate text-sm text-subtle">
            {formatDate(item.preferredDate)}, {windowLabel(item.preferredWindow)}, {item.address.city},{" "}
            {item.address.state}
          </p>
        </div>

        <p className="hidden text-right text-xs text-subtle sm:block">
          Requested
          <br />
          {timeAgo(item.createdAt)}
        </p>

        <ChevronRight className="size-5 shrink-0 text-subtle" aria-hidden />
      </Link>
    </li>
  );
}

function TechnicianRow({ item }: { item: TechnicianListItem }) {
  const hasId = item.documents.some((doc) => doc.type === "id_card");
  const firstArea = item.workingLocations[0];
  const moreAreas = item.workingLocations.length - 1;

  return (
    <li>
      <Link
        href={`/admin/technicians/${item._id}`}
        className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-paper"
      >
        <UserAvatar name={item.user.fullName} url={item.user.avatar?.url} size={44} />

        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink">{item.user.fullName}</p>
          <p className="truncate text-sm text-muted">{item.specializations.join(", ")}</p>
          <p className="truncate text-sm text-subtle">
            {firstArea ? `${firstArea.city}, ${firstArea.state}` : "No area added"}
            {moreAreas > 0 ? ` and ${moreAreas} more` : ""}
          </p>
        </div>

        <div className="hidden text-right sm:block">
          <span
            className={clsx(
              "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
              hasId ? "bg-success-soft text-success" : "bg-warning-soft text-warning"
            )}
          >
            {hasId ? "ID uploaded" : "No ID yet"}
          </span>
          <p className="mt-1 text-xs text-subtle">Applied {timeAgo(item.createdAt)}</p>
        </div>

        <ChevronRight className="size-5 shrink-0 text-subtle" aria-hidden />
      </Link>
    </li>
  );
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default async function DashboardHome() {
  // A layout does not run again when you move between pages, so every page checks for itself
  const user = await requireUser();

  const [bookings, technicians] = await Promise.all([loadBookings(), loadTechnicians()]);

  // Constants, so TypeScript keeps them narrowed inside the callbacks below
  const bookingStats = bookings.stats;
  const techStats = technicians.stats;

  const bookingLedger: LedgerItem[] = bookingStats
    ? (
        [
          ["pending_review", true],
          ["awaiting_quotation", true],
          ["quote_sent", false],
          ["awaiting_payment", false],
          ["confirmed", false],
        ] as const
      ).map(([key, alert]) => ({
        key,
        label: bookingStatusStyles[key].label,
        value: bookingStats[key],
        href: `/admin/bookings?status=${key}`,
        dot: bookingStatusStyles[key].dot,
        alert,
      }))
    : [];

  const techLedger: LedgerItem[] = techStats
    ? [
        ...(["pending", "approved", "rejected", "suspended"] as const).map((key) => ({
          key,
          label: statusStyles[key].label,
          value: techStats[key],
          href: `/admin/technicians?status=${key}`,
          dot: statusStyles[key].dot,
          alert: key === "pending",
        })),
        { key: "total", label: "All technicians", value: techStats.total, href: "/admin/technicians" },
      ]
    : [];

  return (
    <div className="space-y-12">
      <PageHeader
        title={`Welcome back, ${user.fullName.split(" ")[0]}`}
        description="Here is what needs your attention."
      />

      <div className="space-y-5">
        <h2 className="text-2xl font-bold tracking-tight text-ink">Bookings</h2>

        {bookings.error ? <Notice>{bookings.error}</Notice> : null}

        {bookingStats ? (
          <>
            <Ledger label="Bookings by status" items={bookingLedger} />
            <Queue
              id="booking-queue"
              title="Requests waiting for review"
              subtitle={
                bookingStats.pending_review === 0
                  ? "Nothing is waiting right now."
                  : `${plural(bookingStats.pending_review, "request needs", "requests need")} a decision, oldest first.`
              }
              viewAllHref={
                bookingStats.pending_review > 0 ? "/admin/bookings?status=pending_review" : undefined
              }
              empty={{
                title: "All caught up",
                text: "New booking requests will show up here as soon as a customer sends one.",
              }}
            >
              {bookings.waiting.length > 0
                ? bookings.waiting.map((item) => <BookingRow key={item._id} item={item} />)
                : null}
            </Queue>
          </>
        ) : null}
      </div>

      <div className="space-y-5">
        <h2 className="text-2xl font-bold tracking-tight text-ink">Technicians</h2>

        {technicians.error ? <Notice>{technicians.error}</Notice> : null}

        {techStats ? (
          <>
            <Ledger label="Technicians by status" items={techLedger} />
            <Queue
              id="technician-queue"
              title="Applications waiting for review"
              subtitle={
                techStats.pending === 0
                  ? "Nothing is waiting right now."
                  : `${plural(techStats.pending, "application needs", "applications need")} a decision, oldest first.`
              }
              viewAllHref={techStats.pending > 0 ? "/admin/technicians?status=pending" : undefined}
              empty={{
                title: "All caught up",
                text: "New technician applications will show up here as soon as someone submits one.",
              }}
            >
              {technicians.pending.length > 0
                ? technicians.pending.map((item) => <TechnicianRow key={item._id} item={item} />)
                : null}
            </Queue>
          </>
        ) : null}
      </div>
    </div>
  );
}