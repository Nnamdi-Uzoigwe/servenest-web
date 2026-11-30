import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { ServiceForm } from "@/app/admin/(dashboard)/services/ServiceForm";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { messageFor } from "@/lib/api-errors";
import { listAdminCategories } from "@/lib/catalog";
import { requireUser } from "@/lib/session";
import type { AdminCategory } from "@/lib/types";

export const metadata: Metadata = { title: "New service" };

export default async function NewServicePage() {
  await requireUser(["admin"]);

  let categories: AdminCategory[] = [];
  let error = "";

  try {
    categories = await listAdminCategories();
  } catch (err) {
    error = messageFor(err);
  }

  const usable = categories.filter((c) => c.isActive);

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/services"
          className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
        >
          <ChevronLeft className="size-4" aria-hidden />
          Services
        </Link>
        <div className="mt-4">
          <PageHeader title="New service" description="It appears in the app as soon as it is visible." />
        </div>
      </div>

      {error ? <Notice>{error}</Notice> : null}

      {!error && usable.length === 0 ? (
        <Notice tone="warning">
          There are no visible categories yet. Create a category first, then add services to it.
        </Notice>
      ) : (
        <ServiceForm categories={usable} canEdit />
      )}
    </div>
  );
}