import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { CategoryForm } from "@/app/admin/(dashboard)/services/CategoryForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "New category" };

export default async function NewCategoryPage() {
  await requireUser(["admin"]);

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
          <PageHeader title="New category" description="Group related services together." />
        </div>
      </div>

      <CategoryForm canEdit />
    </div>
  );
}