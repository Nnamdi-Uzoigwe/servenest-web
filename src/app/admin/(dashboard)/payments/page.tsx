import type { Metadata } from "next";
import clsx from "clsx";
import Link from "next/link";
import {
  FLAG_TEXT,
  PaymentStatusChip,
  howPaid,
} from "@/components/payments/PaymentStatusChip";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { messageFor } from "@/lib/api-errors";
import { formatDateTime } from "@/lib/format";
import { formatKobo } from "@/lib/kobo";
import { listPayments, type PaymentQuery } from "@/lib/payments";
import { requireUser } from "@/lib/session";
import type { PaymentItem, PaymentList } from "@/lib/types";

export const metadata: Metadata = { title: "Payments" };

const PAGE_SIZE = 20;

const TABS = [
  { key: "all", label: "All" },
  { key: "paid", label: "Paid" },
  { key: "attention", label: "Needs attention" },
  { key: "failed", label: "Failed" },
] as const;

type Tab = (typeof TABS)[number]["key"];

const QUERY: Record<Tab, PaymentQuery> = {
  all: {},
  paid: { status: "paid" },
  attention: { flagged: true },
  failed: { status: "failed" },
};

const pick = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

function href(tab: Tab, q?: string, page?: number) {
  const sp = new URLSearchParams();
  if (tab !== "all") sp.set("tab", tab);
  if (q) sp.set("q", q);
  if (page && page > 1) sp.set("page", String(page));

  const qs = sp.toString();
  return `/admin/payments${qs ? `?${qs}` : ""}`;
}

function Row({ item }: { item: PaymentItem }) {
  return (
    <li>
      <Link
        href={`/admin/payments/${item.reference}`}
        className="block px-5 py-4 transition-colors hover:bg-paper md:grid md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_9rem_9rem_minmax(0,1fr)] md:items-center md:gap-4"
      >
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{item.reference}</p>
          <p className="text-sm text-muted">Booking {item.bookingReference}</p>
        </div>

        <p className="mt-2 truncate text-sm text-body md:mt-0">{item.customer?.fullName ?? "Customer"}</p>

        <div className="mt-2 md:mt-0">
          <p className="font-semibold text-ink">{formatKobo(item.amount)}</p>
          <p className="text-xs text-muted">{howPaid(item.method, item.channel)}</p>
        </div>

        <div className="mt-2 flex flex-col items-start gap-1.5 md:mt-0">
          <PaymentStatusChip status={item.status} />
          {item.refundedAmount > 0 ? (
            <span className="text-xs text-muted">
              {item.refundedAmount >= item.amount
                ? "Refunded in full"
                : `Refunded ${formatKobo(item.refundedAmount)}`}
            </span>
          ) : null}
        </div>

        <div className="mt-2 md:mt-0">
          <p className="text-sm text-muted">{formatDateTime(item.paidAt ?? item.createdAt)}</p>
          {item.flag ? (
            <p className="mt-0.5 line-clamp-2 text-xs font-medium text-warning">
              {FLAG_TEXT[item.flag] ?? "Needs a look"}
            </p>
          ) : null}
        </div>
      </Link>
    </li>
  );
}

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const sp = await searchParams;

  const tab = (TABS.find((t) => t.key === pick(sp.tab))?.key ?? "all") as Tab;
  const q = pick(sp.q)?.trim().slice(0, 100) || undefined;
  const page = Math.max(1, Math.floor(Number(pick(sp.page))) || 1);

  let list: PaymentList | null = null;
  let error = "";

  try {
    list = await listPayments({ ...QUERY[tab], q, page, limit: PAGE_SIZE });
  } catch (err) {
    error = messageFor(err);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Payments" description="Every payment, and the ones that need a person." />

      {error ? <Notice>{error}</Notice> : null}

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line">
        <nav aria-label="Payment lists" className="flex gap-1">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={href(t.key, q)}
              aria-current={t.key === tab ? "page" : undefined}
              className={clsx(
                "-mb-px whitespace-nowrap border-b-2 px-3 pb-3 text-sm font-medium transition-colors",
                t.key === tab ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
              )}
            >
              {t.label}
            </Link>
          ))}
        </nav>

        <form action="/admin/payments" method="get" className="mb-3 flex gap-2">
          {tab !== "all" ? <input type="hidden" name="tab" value={tab} /> : null}
          <label htmlFor="payment-search" className="sr-only">
            Search by payment or booking reference
          </label>
          <input
            id="payment-search"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="SNP-... or SN-000123"
            className="h-10 w-56 rounded-control border-2 border-transparent bg-field px-3 text-sm outline-none placeholder:text-subtle focus:border-ink focus:bg-white"
          />
          <button
            type="submit"
            className="h-10 rounded-control bg-ink px-4 text-sm font-semibold text-champagne hover:bg-ink-deep"
          >
            Search
          </button>
        </form>
      </div>

      {list ? (
        list.items.length > 0 ? (
          <>
            <ul className="divide-y divide-line overflow-hidden rounded-panel border border-line bg-white">
              {list.items.map((item) => (
                <Row key={item._id} item={item} />
              ))}
            </ul>

            {list.pagination.pages > 1 ? (
              <div className="flex items-center justify-between text-sm">
                {page > 1 ? (
                  <Link href={href(tab, q, page - 1)} className="font-medium text-ink underline underline-offset-4">
                    Newer
                  </Link>
                ) : (
                  <span />
                )}
                <span className="text-muted">
                  Page {page} of {list.pagination.pages}
                </span>
                {page < list.pagination.pages ? (
                  <Link href={href(tab, q, page + 1)} className="font-medium text-ink underline underline-offset-4">
                    Older
                  </Link>
                ) : (
                  <span />
                )}
              </div>
            ) : null}
          </>
        ) : (
          <div className="rounded-panel border border-line px-6 py-14">
            <p className="font-semibold text-ink">
              {tab === "attention" ? "Nothing needs attention" : "No payments here"}
            </p>
            <p className="mt-1 max-w-md text-sm text-muted">
              {tab === "attention"
                ? "Payments that need a refund decision or do not match show up here."
                : "Payments appear as customers pay for their bookings."}
            </p>
          </div>
        )
      ) : null}
    </div>
  );
}