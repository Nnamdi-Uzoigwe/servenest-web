import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { ServiceForm } from "@/app/admin/(dashboard)/services/ServiceForm";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { ApiError } from "@/lib/api";
import { messageFor } from "@/lib/api-errors";
import { getAdminService, listAdminCategories } from "@/lib/catalog";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Edit service" };

async function load(id: string) {
  try {
    const [service, categories] = await Promise.all([getAdminService(id), listAdminCategories()]);
    return { service, categories } as const;
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    return { error: messageFor(err) } as const;
  }
}

export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const result = await load(id);

  if ("error" in result) {
    return (
      <div className="space-y-4">
        <Notice>{result.error}</Notice>
        <Link href="/admin/services" className="text-sm font-medium text-ink underline underline-offset-4">
          Back to services
        </Link>
      </div>
    );
  }

  const { service, categories } = result;
  const isAdmin = user.role === "admin";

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
          <PageHeader title={service.name} description={`Link name: ${service.slug}`} />
        </div>
      </div>

      <ServiceForm
        key={service._id}
        service={service}
        categories={categories.map((c) => ({ _id: c._id, name: c.name, isActive: c.isActive }))}
        canEdit={isAdmin}
      />
    </div>
  );
}