"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { LoaderCircle } from "lucide-react";
import {
  saveCategoryAction,
  type FormState,
} from "@/app/admin/(dashboard)/services/actions";
import { CategoryIcon } from "@/components/catalog/CategoryIcon";
import { ImageUploader } from "@/components/catalog/ImageUploader";
import { Button, buttonClasses } from "@/components/ui/Button";
import { CheckboxField } from "@/components/ui/CheckboxField";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { ICON_OPTIONS } from "@/lib/catalog-constants";
import type { AdminCategory, IconKey } from "@/lib/types";

interface CategoryFormProps {
  category?: AdminCategory;
  canEdit: boolean;
}

export function CategoryForm({ category, canEdit }: CategoryFormProps) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCategoryAction, {});
  const [icon, setIcon] = useState<IconKey>(category?.iconKey ?? "other");
  const fe = state.fieldErrors ?? {};

  return (
    <form
      noValidate
      // Submitted by hand so React does not clear the fields when there is an error to fix
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      {category ? <input type="hidden" name="id" value={category._id} /> : null}

      <fieldset disabled={!canEdit || pending} className="contents">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-6">
            <Field
              label="Name"
              name="name"
              defaultValue={category?.name}
              error={fe.name}
              placeholder="Plumbing"
              maxLength={60}
            />

            <Textarea
              label="Description"
              name="description"
              rows={3}
              maxLength={300}
              defaultValue={category?.description}
              error={fe.description}
              hint="One line that tells customers what is inside."
            />

            <div className="grid items-end gap-4 sm:grid-cols-[1fr_auto]">
              <Select
                label="Icon"
                name="iconKey"
                value={icon}
                onChange={(e) => setIcon(e.target.value as IconKey)}
                error={fe.iconKey}
                hint="Shown in the app when the category has no image."
              >
                {ICON_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>

              <span className="mb-7 grid size-12 place-items-center rounded-control bg-champagne text-ink">
                <CategoryIcon iconKey={icon} className="size-6" />
              </span>
            </div>

            <div className="max-w-40">
              <Field
                label="Order"
                name="sortOrder"
                type="number"
                inputMode="numeric"
                min={0}
                max={1000}
                defaultValue={category?.sortOrder ?? 0}
                error={fe.sortOrder}
                hint="Lower numbers come first."
              />
            </div>
          </div>

          <div className="space-y-8">
            <ImageUploader
              label="Category image"
              hint="Shown on the customer Home. 4:3 works best."
              initial={category?.image}
              disabled={!canEdit || pending}
            />

            <CheckboxField
              name="isActive"
              label="Visible in the app"
              hint="Hidden categories, and the services inside them, disappear from the catalogue."
              defaultChecked={category?.isActive ?? true}
            />
          </div>
        </div>
      </fieldset>

      {state.error ? (
        <div className="mt-8">
          <Notice>{state.error}</Notice>
        </div>
      ) : null}

      {!canEdit ? (
        <div className="mt-8">
          <Notice tone="info">
            Only administrators can change categories. You can view this one.
          </Notice>
        </div>
      ) : null}

      <div className="mt-8 flex flex-wrap gap-3">
        {canEdit ? (
          <Button type="submit" disabled={pending}>
            {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
            {category ? "Save changes" : "Create category"}
          </Button>
        ) : null}
        <Link href="/admin/services/categories" className={buttonClasses({ variant: "ghost" })}>
          {canEdit ? "Cancel" : "Back to categories"}
        </Link>
      </div>
    </form>
  );
}