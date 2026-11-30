import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { CategoryForm } from "@/app/admin/(dashboard)/services/CategoryForm";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { ApiError } from "@/lib/api";
import { messageFor } from "@/lib/api-errors";
import { getAdminCategory } from "@/lib/catalog";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Edit category" };

async function load(id: string) {
  try {
    return { category: await getAdminCategory(id) } as const;
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    return { error: messageFor(err) } as const;
  }
}

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const result = await load(id);

  if ("error" in result) {
    return (
      <div className="space-y-4">
        <Notice>{result.error}</Notice>
        <Link
          href="/admin/services/categories"
          className="text-sm font-medium text-ink underline underline-offset-4"
        >
          Back to categories
        </Link>
      </div>
    );
  }

  const { category } = result;

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/services/categories"
          className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
        >
          <ChevronLeft className="size-4" aria-hidden />
          Categories
        </Link>
        <div className="mt-4">
          <PageHeader title={category.name} description={`Link name: ${category.slug}`} />
        </div>
      </div>

      <CategoryForm key={category._id} category={category} canEdit={user.role === "admin"} />
    </div>
  );
}