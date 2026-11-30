import type { Metadata } from "next";
import clsx from "clsx";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import {
  setServiceFlagAction,
} from "@/app/admin/(dashboard)/services/actions";
import { CatalogThumb } from "@/components/catalog/CatalogThumb";
import { SectionTabs } from "@/components/catalog/SectionTabs";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Select } from "@/components/ui/Select";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { messageFor } from "@/lib/api-errors";
import { listAdminCategories, listAdminServices } from "@/lib/catalog";
import { formatDuration, formatNaira } from "@/lib/money";
import { requireUser } from "@/lib/session";
import type { AdminCategory, AdminService, AdminServiceList } from "@/lib/types";

export const metadata: Metadata = { title: "Services" };

const PAGE_SIZE = 15;
const ID = /^[a-f0-9]{24}$/i;

const GRID =
  "md:grid md:grid-cols-[minmax(0,2.6fr)_minmax(0,1.4fr)_6.5rem_5.5rem_5rem_6.5rem] md:items-center md:gap-4";

interface LinkParams {
  category?: string;
  q?: string;
  status?: string;
  availability?: string;
  page?: number;
}

function href(p: LinkParams) {
  const sp = new URLSearchParams();
  if (p.category) sp.set("category", p.category);
  if (p.q) sp.set("q", p.q);
  if (p.status) sp.set("status", p.status);
  if (p.availability) sp.set("availability", p.availability);
  if (p.page && p.page > 1) sp.set("page", String(p.page));
  const qs = sp.toString();
  return `/admin/services${qs ? `?${qs}` : ""}`;
}

function pick(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function Chip({ on, yes, no }: { on: boolean; yes: string; no: string }) {
  return (
    <span
      className={clsx(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
        on ? "bg-success-soft text-success" : "bg-field text-muted"
      )}
    >
      {on ? yes : no}
    </span>
  );
}

function Row({ service: s, isAdmin }: { service: AdminService; isAdmin: boolean }) {
  return (
    <li className={clsx("px-5 py-4", GRID)}>
      <div className="flex min-w-0 items-center gap-3">
        <CatalogThumb image={s.image} iconKey={s.category.iconKey} />
        <div className="min-w-0">
          <Link
            href={`/admin/services/${s._id}`}
            className="block truncate font-semibold text-ink hover:underline"
          >
            {s.name}
          </Link>
          <p className="truncate text-sm text-subtle">{s.isFeatured ? "Popular service" : s.slug}</p>
        </div>
      </div>

      <p className="mt-2 truncate text-sm text-muted md:mt-0">
        {s.category.name}
        {s.category.isActive ? "" : " (hidden)"}
      </p>

      <p className="mt-1 text-sm font-medium text-body md:mt-0">{formatNaira(s.startingPrice)}</p>
      <p className="text-sm text-muted">{formatDuration(s.estimatedDurationMinutes)}</p>

      <div className="mt-3 flex items-center gap-2 md:mt-0">
        {isAdmin ? (
          <ToggleSwitch
            label={`${s.name}: visible in the app`}
            checked={s.isActive}
            onChange={setServiceFlagAction.bind(null, s._id, "isActive")}
          />
        ) : (
          <Chip on={s.isActive} yes="Visible" no="Hidden" />
        )}
        <span className="text-sm text-muted md:sr-only">Visible</span>
      </div>

      <div className="mt-2 flex items-center gap-2 md:mt-0">
        {isAdmin ? (
          <ToggleSwitch
            label={`${s.name}: available for booking`}
            checked={s.isAvailable}
            onChange={setServiceFlagAction.bind(null, s._id, "isAvailable")}
          />
        ) : (
          <Chip on={s.isAvailable} yes="Available" no="Paused" />
        )}
        <span className="text-sm text-muted md:sr-only">Available</span>
      </div>
    </li>
  );
}

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const sp = await searchParams;

  const rawCategory = pick(sp.category);
  const category = rawCategory && ID.test(rawCategory) ? rawCategory : undefined;
  const rawStatus = pick(sp.status);
  const status = rawStatus === "active" || rawStatus === "inactive" ? rawStatus : undefined;
  const rawAvailability = pick(sp.availability);
  const availability =
    rawAvailability === "available" || rawAvailability === "unavailable"
      ? rawAvailability
      : undefined;
  const q = pick(sp.q)?.trim().slice(0, 100) || undefined;
  const page = Math.max(1, Math.floor(Number(pick(sp.page))) || 1);

  let categories: AdminCategory[] = [];
  let list: AdminServiceList | null = null;
  let error = "";

  try {
    [categories, list] = await Promise.all([
      listAdminCategories(),
      listAdminServices({ category, q, status, availability, page, limit: PAGE_SIZE }),
    ]);
  } catch (err) {
    error = messageFor(err);
  }

  // The page number was past the end, for example after a filter narrowed the list
  if (list && list.items.length === 0 && page > 1) {
    redirect(href({ category, q, status, availability }));
  }

  const total = list?.pagination.total ?? 0;
  const pages = list?.pagination.pages ?? 1;
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);
  const filtered = !!(category || q || status || availability);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Services"
        description="What customers can book, and what it costs."
        actions={
          isAdmin ? (
            <Link href="/admin/services/new" className={buttonClasses({ size: "sm" })}>
              New service
            </Link>
          ) : undefined
        }
      />

      <SectionTabs active="services" />

      {error ? <Notice>{error}</Notice> : null}

      {list ? (
        <>
          <form action="/admin/services" method="get" className="flex flex-wrap items-end gap-3">
            <div className="w-full sm:w-52">
              <Select label="Category" name="category" defaultValue={category ?? ""} compact hideLabel>
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="w-[calc(50%-0.375rem)] sm:w-40">
              <Select label="Status" name="status" defaultValue={status ?? ""} compact hideLabel>
                <option value="">Any visibility</option>
                <option value="active">Visible</option>
                <option value="inactive">Hidden</option>
              </Select>
            </div>
            <div className="w-[calc(50%-0.375rem)] sm:w-40">
              <Select
                label="Availability"
                name="availability"
                defaultValue={availability ?? ""}
                compact
                hideLabel
              >
                <option value="">Any availability</option>
                <option value="available">Available</option>
                <option value="unavailable">Paused</option>
              </Select>
            </div>

            <div className="relative">
              <label htmlFor="q" className="sr-only">
                Search services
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
                placeholder="Search by name"
                className="h-10 w-52 rounded-control border-2 border-transparent bg-field pl-9 pr-3 text-sm outline-none placeholder:text-subtle focus:border-ink focus:bg-white"
              />
            </div>

            <button type="submit" className={buttonClasses({ size: "sm" })}>
              Apply
            </button>
            {filtered ? (
              <Link
                href="/admin/services"
                className="pb-2 text-sm font-medium text-ink underline underline-offset-4"
              >
                Clear
              </Link>
            ) : null}
          </form>

          {list.items.length > 0 ? (
            <>
              <p className="text-sm text-muted">
                {total} {total === 1 ? "service" : "services"}
              </p>

              <section className="overflow-hidden rounded-panel border border-line bg-white">
                <div
                  className={clsx(
                    "hidden border-b border-line bg-paper px-5 py-3 text-xs font-medium text-muted",
                    GRID
                  )}
                >
                  <span>Service</span>
                  <span>Category</span>
                  <span>From</span>
                  <span>Duration</span>
                  <span>Visible</span>
                  <span>Available</span>
                </div>

                <ul className="divide-y divide-line">
                  {list.items.map((service) => (
                    <Row key={service._id} service={service} isAdmin={isAdmin} />
                  ))}
                </ul>
              </section>

              {pages > 1 ? (
                <nav aria-label="Pagination" className="flex items-center justify-between">
                  <p className="text-sm text-muted">
                    Showing {from} to {to} of {total}
                  </p>
                  <div className="flex gap-2">
                    {page > 1 ? (
                      <Link
                        href={href({ category, q, status, availability, page: page - 1 })}
                        className={buttonClasses({ variant: "outline", size: "sm" })}
                      >
                        Previous
                      </Link>
                    ) : null}
                    {page < pages ? (
                      <Link
                        href={href({ category, q, status, availability, page: page + 1 })}
                        className={buttonClasses({ variant: "outline", size: "sm" })}
                      >
                        Next
                      </Link>
                    ) : null}
                  </div>
                </nav>
              ) : null}
            </>
          ) : (
            <div className="rounded-panel border border-line px-6 py-14">
              <p className="font-semibold text-ink">
                {filtered ? "No services match" : "No services yet"}
              </p>
              <p className="mt-1 max-w-md text-sm text-muted">
                {filtered
                  ? "Try a different filter or search."
                  : "Run the catalogue seed on the backend, or create your first service."}
              </p>
              {filtered ? (
                <Link
                  href="/admin/services"
                  className="mt-4 inline-block text-sm font-semibold text-ink underline underline-offset-4"
                >
                  Clear filters
                </Link>
              ) : null}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}