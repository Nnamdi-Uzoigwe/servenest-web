import type { Metadata } from "next";
import Link from "next/link";
import {
  setCategoryActiveAction,
} from "@/app/admin/(dashboard)/services/actions";
import { DeleteCategoryButton } from "@/app/admin/(dashboard)/services/DeleteCategoryButton";
import { CatalogThumb } from "@/components/catalog/CatalogThumb";
import { SectionTabs } from "@/components/catalog/SectionTabs";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { messageFor } from "@/lib/api-errors";
import { listAdminCategories } from "@/lib/catalog";
import { requireUser } from "@/lib/session";
import type { AdminCategory } from "@/lib/types";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const user = await requireUser();
  const isAdmin = user.role === "admin";

  let categories: AdminCategory[] = [];
  let error = "";

  try {
    categories = await listAdminCategories();
  } catch (err) {
    error = messageFor(err);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Services"
        description="What customers can book, and what it costs."
        actions={
          isAdmin ? (
            <Link href="/admin/services/categories/new" className={buttonClasses({ size: "sm" })}>
              New category
            </Link>
          ) : undefined
        }
      />

      <SectionTabs active="categories" />

      {error ? <Notice>{error}</Notice> : null}

      {!error && categories.length === 0 ? (
        <div className="rounded-panel border border-line px-6 py-14">
          <p className="font-semibold text-ink">No categories yet</p>
          <p className="mt-1 max-w-md text-sm text-muted">
            Run the catalogue seed on the backend, or create your first category.
          </p>
        </div>
      ) : null}

      {categories.length > 0 ? (
        <section className="overflow-hidden rounded-panel border border-line bg-white">
          <ul className="divide-y divide-line">
            {categories.map((c) => (
              <li
                key={c._id}
                className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4"
              >
                <div className="flex min-w-0 flex-1 basis-64 items-center gap-3">
                  <CatalogThumb image={c.image} iconKey={c.iconKey} size={48} />
                  <div className="min-w-0">
                    <Link
                      href={`/admin/services/categories/${c._id}`}
                      className="block truncate font-semibold text-ink hover:underline"
                    >
                      {c.name}
                    </Link>
                    <p className="truncate text-sm text-muted">{c.description || "No description"}</p>
                  </div>
                </div>

                <p className="w-36 text-sm text-muted">
                  {c.activeServiceCount ?? 0} visible of {c.serviceCount ?? 0}
                </p>

                <p className="w-16 text-sm text-muted">Order {c.sortOrder}</p>

                <div className="flex w-32 items-center gap-2">
                  {isAdmin ? (
                    <ToggleSwitch
                      label={`${c.name}: visible in the app`}
                      checked={c.isActive}
                      onChange={setCategoryActiveAction.bind(null, c._id)}
                    />
                  ) : null}
                  <span className="text-sm text-muted">{c.isActive ? "Visible" : "Hidden"}</span>
                </div>

                <div className="flex w-28 items-center justify-end gap-4">
                  <Link
                    href={`/admin/services/categories/${c._id}`}
                    className="text-sm font-medium text-ink underline underline-offset-4"
                  >
                    {isAdmin ? "Edit" : "View"}
                  </Link>
                  {isAdmin && (c.serviceCount ?? 0) === 0 ? (
                    <DeleteCategoryButton id={c._id} name={c.name} />
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}