"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { LoaderCircle } from "lucide-react";
import {
  saveServiceAction,
  type FormState,
} from "@/app/admin/(dashboard)/services/actions";
import { ImageUploader } from "@/components/catalog/ImageUploader";
import { Button, buttonClasses } from "@/components/ui/Button";
import { CheckboxField } from "@/components/ui/CheckboxField";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { DEFAULT_PRICING_NOTE } from "@/lib/catalog-constants";
import { formatDuration, koboToInput } from "@/lib/money";
import type { AdminService } from "@/lib/types";

interface ServiceFormProps {
  service?: AdminService;
  categories: { _id: string; name: string; isActive: boolean }[];
  canEdit: boolean;
}

export function ServiceForm({ service, categories, canEdit }: ServiceFormProps) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveServiceAction, {});
  const [minutes, setMinutes] = useState(String(service?.estimatedDurationMinutes ?? 60));
  const fe = state.fieldErrors ?? {};

  const minutesNumber = Number(minutes);
  const durationHint =
    Number.isInteger(minutesNumber) && minutesNumber >= 15 && minutesNumber <= 1440
      ? formatDuration(minutesNumber)
      : "Between 15 minutes and 24 hours";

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
      {service ? <input type="hidden" name="id" value={service._id} /> : null}

      <fieldset disabled={!canEdit || pending} className="contents">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-6">
            <Select
              label="Category"
              name="category"
              defaultValue={service?.category._id ?? ""}
              error={fe.category}
            >
              <option value="" disabled>
                Choose a category
              </option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                  {c.isActive ? "" : " (hidden)"}
                </option>
              ))}
            </Select>

            <Field
              label="Name"
              name="name"
              defaultValue={service?.name}
              error={fe.name}
              placeholder="Leak repair (taps and pipes)"
              maxLength={80}
            />

            <Textarea
              label="Description"
              name="description"
              rows={4}
              maxLength={1000}
              defaultValue={service?.description}
              error={fe.description}
              hint="What the service covers, in plain words."
            />

            <div className="grid gap-6 sm:grid-cols-2">
              <Field
                label="Starting price"
                name="price"
                inputMode="decimal"
                leading="₦"
                defaultValue={service ? koboToInput(service.startingPrice) : ""}
                error={fe.price}
                placeholder="8500"
                hint="Shown as a starting price. The final price is set in the quote."
              />

              <Field
                label="Estimated duration"
                name="duration"
                type="number"
                inputMode="numeric"
                min={15}
                max={1440}
                step={5}
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                error={fe.duration}
                hint={durationHint}
                trailing={<span className="text-sm text-muted">min</span>}
              />
            </div>

            <Field
              label="Note under the price"
              name="pricingNote"
              defaultValue={service?.pricingNote ?? DEFAULT_PRICING_NOTE}
              error={fe.pricingNote}
              maxLength={200}
            />
          </div>

          <div className="space-y-8">
            <ImageUploader
              label="Service image (optional)"
              hint="Customers see the category image when a service has none. 4:3 works best."
              initial={service?.image}
              disabled={!canEdit || pending}
            />

            <div className="space-y-4">
              <CheckboxField
                name="isActive"
                label="Visible in the app"
                hint="Hidden services disappear from the catalogue."
                defaultChecked={service?.isActive ?? true}
              />
              <CheckboxField
                name="isAvailable"
                label="Available for booking"
                hint="Turn off to keep it visible but pause new bookings."
                defaultChecked={service?.isAvailable ?? true}
              />
              <CheckboxField
                name="isFeatured"
                label="Show in popular services"
                hint="Featured services appear first on the customer Home."
                defaultChecked={service?.isFeatured ?? false}
              />
            </div>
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
          <Notice tone="info">Only administrators can change services. You can view this one.</Notice>
        </div>
      ) : null}

      <div className="mt-8 flex flex-wrap gap-3">
        {canEdit ? (
          <Button type="submit" disabled={pending}>
            {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
            {service ? "Save changes" : "Create service"}
          </Button>
        ) : null}
        <Link href="/admin/services" className={buttonClasses({ variant: "ghost" })}>
          {canEdit ? "Cancel" : "Back to services"}
        </Link>
      </div>
    </form>
  );
}