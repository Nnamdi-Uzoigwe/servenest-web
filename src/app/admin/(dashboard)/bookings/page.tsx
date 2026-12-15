import type { Metadata } from "next";
import clsx from "clsx";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { BookingStatusChip, bookingStatusStyles } from "@/components/bookings/BookingStatusChip";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Select } from "@/components/ui/Select";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { messageFor } from "@/lib/api-errors";
import { getBookingStats, listAdminBookings } from "@/lib/bookings";
import { listAdminCategories } from "@/lib/catalog";
import { timeAgo } from "@/lib/format";
import { formatDate, windowLabel } from "@/lib/lagos-time";
import { NIGERIAN_STATES } from "@/lib/nigeria";
import { requireUser } from "@/lib/session";
import type {
  AdminBookingList,
  AdminBookingListItem,
  AdminCategory,
  BookingStats,
  BookingStatus,
} from "@/lib/types";

export const metadata: Metadata = { title: "Bookings" };

const PAGE_SIZE = 15;
const ID = /^[a-f0-9]{24}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const STATUSES = Object.keys(bookingStatusStyles) as BookingStatus[];

const GRID =
  "md:grid md:grid-cols-[minmax(0,2.2fr)_minmax(0,1.6fr)_minmax(0,1.8fr)_8.5rem_6.5rem] md:items-center md:justify-items-start md:gap-4";

type Sort = "newest" | "oldest" | "scheduled";

interface LinkParams {
  status?: BookingStatus;
  issue?: boolean;
  q?: string;
  category?: string;
  state?: string;
  city?: string;
  from?: string;
  to?: string;
  sort?: Sort;
  page?: number;
}

function href(p: LinkParams) {
  const sp = new URLSearchParams();
  if (p.status) sp.set("status", p.status);
  if (p.q) sp.set("q", p.q);
  if (p.category) sp.set("category", p.category);
  if (p.state) sp.set("state", p.state);
  if (p.city) sp.set("city", p.city);
  if (p.from) sp.set("from", p.from);
  if (p.to) sp.set("to", p.to);
  if (p.sort) sp.set("sort", p.sort);
  if (p.issue) sp.set("issue", "1");
  if (p.page && p.page > 1) sp.set("page", String(p.page));
  const qs = sp.toString();
  return `/admin/bookings${qs ? `?${qs}` : ""}`;
}

function pick(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function Row({ item }: { item: AdminBookingListItem }) {
  return (
    <li>
      <Link
        href={`/admin/bookings/${item.reference}`}
        className={clsx("block px-5 py-4 transition-colors hover:bg-paper", GRID)}
      >
        <div className="min-w-0">
          <p className="font-semibold text-ink">{item.reference}</p>
          <p className="truncate text-sm text-muted">{item.serviceSnapshot.name}</p>
        </div>

        <div className="mt-3 flex min-w-0 items-center gap-2.5 md:mt-0">
          <UserAvatar name={item.customer.fullName} url={item.customer.avatar?.url} size={32} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-body">{item.customer.fullName}</p>
            <p className="truncate text-xs text-subtle">{item.contactPhone}</p>
          </div>
        </div>

        <div className="mt-3 min-w-0 md:mt-0">
          <p className="truncate text-sm text-body">
            {formatDate(item.preferredDate)}, {windowLabel(item.preferredWindow)}
          </p>
          <p className="truncate text-xs text-subtle">
            {item.address.city}, {item.address.state}
          </p>
        </div>

        <div className="mt-3 flex flex-col items-start gap-1.5 md:mt-0">
          <BookingStatusChip status={item.status} />
          {item.jobIssueOpen ? (
            <span className="rounded-full bg-warning-soft px-2.5 py-1 text-xs font-medium text-warning">
              Issue flagged
            </span>
          ) : null}
        </div>

        <p className="mt-2 text-xs text-subtle md:mt-0 md:text-sm md:text-muted">
          {timeAgo(item.createdAt)}
        </p>
      </Link>
    </li>
  );
}

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const sp = await searchParams;

  const status = STATUSES.find((s) => s === pick(sp.status));
  const q = pick(sp.q)?.trim().slice(0, 100) || undefined;
  const rawCategory = pick(sp.category);
  const category = rawCategory && ID.test(rawCategory) ? rawCategory : undefined;
  const rawState = pick(sp.state);
  const state = NIGERIAN_STATES.find((s) => s === rawState);
  const city = pick(sp.city)?.trim().slice(0, 60) || undefined;
  const rawFrom = pick(sp.from);
  const rawTo = pick(sp.to);
  const from = rawFrom && DATE.test(rawFrom) ? rawFrom : undefined;
  const to = rawTo && DATE.test(rawTo) ? rawTo : undefined;
  const page = Math.max(1, Math.floor(Number(pick(sp.page))) || 1);
  const issue = pick(sp.issue) === "1";

  const requested = pick(sp.sort);
  const explicitSort: Sort | undefined =
    requested === "newest" || requested === "oldest" || requested === "scheduled"
      ? requested
      : undefined;
  // "Needs review" is a queue, so the longest waiting request comes first
  const sort: Sort = explicitSort ?? (status === "pending_review" ? "oldest" : "newest");

  let stats: BookingStats | null = null;
  let list: AdminBookingList | null = null;
  let categories: AdminCategory[] = [];
  let error = "";

  try {
    [stats, list, categories] = await Promise.all([
      getBookingStats(),
      listAdminBookings({
        status,
        q,
        category,
        state,
        city,
        from,
        to,
        sort,
        page,
        limit: PAGE_SIZE,
        ...(issue ? { issue: "1" as const } : {}),
      }),
      listAdminCategories(),
    ]);
  } catch (err) {
    error = messageFor(err);
  }

  const filters = { q, category, state, city, from, to, issue };
  const openIssues = (stats as (BookingStats & { openIssues?: number }) | null)?.openIssues ?? 0;

  // The page number was past the end, for example after a status change emptied the last page
  if (list && list.items.length === 0 && page > 1) {
    redirect(href({ status, ...filters, sort: explicitSort }));
  }

  const total = list?.pagination.total ?? 0;
  const pages = list?.pagination.pages ?? 1;
  const from_ = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to_ = Math.min(page * PAGE_SIZE, total);
  const filtered = !!(q || category || state || city || from || to || issue);

  const tabs: { key: BookingStatus | "all"; label: string }[] = [
    { key: "all", label: "All" },
    ...STATUSES.map((s) => ({ key: s, label: bookingStatusStyles[s].label })),
  ];

  const sorts: { key: Sort; label: string }[] = [
    { key: "newest", label: "Newest" },
    { key: "oldest", label: "Oldest" },
    { key: "scheduled", label: "Job date" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Bookings" description="Review requests and follow every job." />

      {error ? <Notice>{error}</Notice> : null}

      {issue ? (
        <Notice tone="info">
          Showing only jobs with a problem the technician flagged.{" "}
          <Link
            href={href({ status, q, category, state, city, from, to, sort: explicitSort })}
            className="font-semibold underline underline-offset-4"
          >
            Show all bookings
          </Link>
        </Notice>
      ) : openIssues > 0 ? (
        <Notice tone="warning">
          {openIssues} {openIssues === 1 ? "job has" : "jobs have"} a problem the technician flagged.{" "}
          <Link
            href={href({ issue: true })}
            className="font-semibold underline underline-offset-4"
          >
            Review {openIssues === 1 ? "it" : "them"}
          </Link>
        </Notice>
      ) : null}

      {stats && list ? (
        <>
          <nav
            aria-label="Filter by status"
            className="-mb-px flex gap-1 overflow-x-auto border-b border-line"
          >
            {tabs.map((tab) => {
              const active = (tab.key === "all" && !status) || tab.key === status;
              const count = stats[tab.key === "all" ? "total" : tab.key];

              return (
                <Link
                  key={tab.key}
                  href={href({
                    status: tab.key === "all" ? undefined : tab.key,
                    ...filters,
                    sort: explicitSort,
                  })}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-3 pb-3 text-sm font-medium transition-colors",
                    active ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
                  )}
                >
                  {tab.label}
                  <span
                    className={clsx(
                      "rounded-full px-2 py-0.5 text-xs",
                      active ? "bg-ink text-champagne" : "bg-field text-muted"
                    )}
                  >
                    {count}
                  </span>
                </Link>
              );
            })}
          </nav>

          <form action="/admin/bookings" method="get" className="flex flex-wrap items-end gap-3">
            {status ? <input type="hidden" name="status" value={status} /> : null}
            {explicitSort ? <input type="hidden" name="sort" value={explicitSort} /> : null}

            <div className="relative">
              <label htmlFor="q" className="sr-only">
                Search bookings
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle"
                aria-hidden
              />
              <input
                id="q"
                name="q"
                type="search"
                defaultValue={q}
                placeholder="Reference, service or customer"
                className="h-10 w-64 rounded-control border-2 border-transparent bg-field pl-9 pr-3 text-sm outline-none placeholder:text-subtle focus:border-ink focus:bg-white"
              />
            </div>

            <div className="w-44">
              <Select label="Category" name="category" defaultValue={category ?? ""} compact hideLabel>
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="w-40">
              <Select label="State" name="state" defaultValue={state ?? ""} compact hideLabel>
                <option value="">All states</option>
                {NIGERIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label htmlFor="city" className="sr-only">
                City or area
              </label>
              <input
                id="city"
                name="city"
                defaultValue={city}
                placeholder="City or area"
                className="h-10 w-36 rounded-control border-2 border-transparent bg-field px-3 text-sm outline-none placeholder:text-subtle focus:border-ink focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="from" className="mb-1 block text-xs text-muted">
                Job date from
              </label>
              <input
                id="from"
                name="from"
                type="date"
                defaultValue={from}
                className="h-10 rounded-control border-2 border-transparent bg-field px-3 text-sm outline-none focus:border-ink focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="to" className="mb-1 block text-xs text-muted">
                to
              </label>
              <input
                id="to"
                name="to"
                type="date"
                defaultValue={to}
                className="h-10 rounded-control border-2 border-transparent bg-field px-3 text-sm outline-none focus:border-ink focus:bg-white"
              />
            </div>

            <button type="submit" className={buttonClasses({ size: "sm" })}>
              Apply
            </button>
            {filtered ? (
              <Link
                href={href({ status, sort: explicitSort })}
                className="pb-2 text-sm font-medium text-ink underline underline-offset-4"
              >
                Clear
              </Link>
            ) : null}
          </form>

          {list.items.length > 0 ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
                <p>
                  {total} {total === 1 ? "booking" : "bookings"}
                </p>
                <p className="flex items-center gap-3">
                  <span>Sort</span>
                  {sorts.map((s) => (
                    <Link
                      key={s.key}
                      href={href({ status, ...filters, sort: s.key })}
                      aria-current={sort === s.key ? "true" : undefined}
                      className={clsx(
                        "font-medium",
                        sort === s.key
                          ? "text-ink underline underline-offset-4"
                          : "text-muted hover:text-ink"
                      )}
                    >
                      {s.label}
                    </Link>
                  ))}
                </p>
              </div>

              <section className="overflow-hidden rounded-panel border border-line bg-white">
                <div
                  className={clsx(
                    "hidden border-b border-line bg-paper px-5 py-3 text-xs font-medium text-muted",
                    GRID
                  )}
                >
                  <span>Booking</span>
                  <span>Customer</span>
                  <span>Job date and place</span>
                  <span>Status</span>
                  <span>Requested</span>
                </div>

                <ul className="divide-y divide-line">
                  {list.items.map((item) => (
                    <Row key={item._id} item={item} />
                  ))}
                </ul>
              </section>

              {pages > 1 ? (
                <nav aria-label="Pagination" className="flex items-center justify-between">
                  <p className="text-sm text-muted">
                    Showing {from_} to {to_} of {total}
                  </p>
                  <div className="flex gap-2">
                    {page > 1 ? (
                      <Link
                        href={href({ status, ...filters, sort: explicitSort, page: page - 1 })}
                        className={buttonClasses({ variant: "outline", size: "sm" })}
                      >
                        Previous
                      </Link>
                    ) : null}
                    {page < pages ? (
                      <Link
                        href={href({ status, ...filters, sort: explicitSort, page: page + 1 })}
                        className={buttonClasses({ variant: "outline", size: "sm" })}
                      >
                        Next
                      </Link>
                    ) : null}
                  </div>
                </nav>
              ) : null}
            </>
          ) : stats.total === 0 ? (
            <div className="rounded-panel border border-line px-6 py-14">
              <p className="font-semibold text-ink">No bookings yet</p>
              <p className="mt-1 max-w-md text-sm text-muted">
                Booking requests appear here as soon as customers send them from the mobile app.
              </p>
            </div>
          ) : (
            <div className="rounded-panel border border-line px-6 py-14">
              <p className="font-semibold text-ink">No bookings match</p>
              <p className="mt-1 max-w-md text-sm text-muted">
                Try a different status, search or filter.
              </p>
              <Link
                href="/admin/bookings"
                className="mt-4 inline-block text-sm font-semibold text-ink underline underline-offset-4"
              >
                Clear filters
              </Link>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}