"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { LoaderCircle, Plus, Trash2 } from "lucide-react";
import {
  sendQuoteAction,
  type QuoteFormState,
} from "@/app/admin/(dashboard)/bookings/quote-actions";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { addDays, formatDateLong, lagosToday } from "@/lib/lagos-time";
import { formatNaira, nairaToKobo } from "@/lib/money";

export interface QuotePrefill {
  items: { label: string; quantity: string; price: string }[];
  discount: string;
  notes: string;
  validDays: number;
}

interface Row {
  key: number;
  label: string;
  quantity: string;
  price: string;
}

interface QuoteBuilderProps {
  reference: string;
  prefill: QuotePrefill;
  // Set when the form started from an earlier quote, so staff know why it is already filled in
  basedOnVersion?: number;
  onCancel: () => void;
  onDone: (message: string) => void;
}

const MAX_ITEMS = 20;
const VALID_DAYS = [1, 2, 3, 5, 7, 10, 14];

const inputClass = (invalid: boolean) =>
  `h-11 w-full rounded-control border-2 bg-field px-3 text-sm text-body outline-none placeholder:text-subtle focus:bg-white ${
    invalid ? "border-danger" : "border-transparent focus:border-ink"
  }`;

export function QuoteBuilder({
  reference,
  prefill,
  basedOnVersion,
  onCancel,
  onDone,
}: QuoteBuilderProps) {
  const [state, action, pending] = useActionState<QuoteFormState, FormData>(sendQuoteAction, {});

  const nextKey = useRef(prefill.items.length);
  const [rows, setRows] = useState<Row[]>(() =>
    prefill.items.map((item, i) => ({ key: i, ...item }))
  );
  const [discount, setDiscount] = useState(prefill.discount);
  const [notes, setNotes] = useState(prefill.notes);
  const [validDays, setValidDays] = useState(prefill.validDays);

  useEffect(() => {
    if (state.success) onDone(state.success);
  }, [state.success, onDone]);

  const fe = state.fieldErrors ?? {};

  // The same whole-kobo maths as the server, so the preview matches what the customer sees
  const lines = rows.map((row) => {
    const price = nairaToKobo(row.price.trim());
    const quantity = /^\d{1,3}$/.test(row.quantity.trim()) ? Number(row.quantity) : NaN;
    return price !== null && quantity >= 1 ? price * quantity : null;
  });
  const subtotal = lines.reduce<number>((sum, line) => sum + (line ?? 0), 0);
  const discountKobo = discount.trim() === "" ? 0 : nairaToKobo(discount.trim());
  const total = discountKobo === null ? null : subtotal - discountKobo;

  const liveProblem =
    discountKobo === null
      ? "Enter the discount as an amount in naira"
      : discountKobo > subtotal
        ? "The discount is more than the items total"
        : total !== null && total <= 0
          ? "The total must be more than zero"
          : null;

  const validUntil = formatDateLong(addDays(lagosToday(), validDays));

  function update(key: number, changes: Partial<Row>) {
    setRows((list) => list.map((row) => (row.key === key ? { ...row, ...changes } : row)));
  }

  function addRow() {
    setRows((list) =>
      list.length >= MAX_ITEMS
        ? list
        : [...list, { key: nextKey.current++, label: "", quantity: "1", price: "" }]
    );
  }

  function removeRow(key: number) {
    setRows((list) => (list.length > 1 ? list.filter((row) => row.key !== key) : list));
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const data = new FormData();
    data.set("ref", reference);
    for (const row of rows) {
      data.append("label", row.label);
      data.append("quantity", row.quantity);
      data.append("price", row.price);
    }
    data.set("discount", discount);
    data.set("notes", notes);
    data.set("validDays", String(validDays));

    // Submitted by hand so the form is not cleared when there is something to fix
    startTransition(() => action(data));
  }

  return (
    <form onSubmit={submit} noValidate className="p-6">
      <h2 className="text-xl font-bold text-ink">Quote for {reference}</h2>
      <p className="mt-2 text-muted">
        The customer sees this exactly as written, and can accept or decline it in the app.
      </p>

      {basedOnVersion ? (
        <div className="mt-4">
          <Notice tone="info">Started from version {basedOnVersion}, so you can revise it.</Notice>
        </div>
      ) : null}

      <div className="mt-6">
        <div className="hidden gap-3 px-1 pb-2 text-xs font-medium text-muted md:grid md:grid-cols-[minmax(0,1fr)_5rem_9rem_7rem_2.5rem]">
          <span>Item</span>
          <span>Qty</span>
          <span>Unit price (₦)</span>
          <span className="text-right">Line total</span>
          <span />
        </div>

        <ul className="space-y-4 md:space-y-3">
          {rows.map((row, i) => {
            const errors = state.itemErrors?.[i];
            const line = lines[i];

            return (
              <li
                key={row.key}
                className="grid grid-cols-[1fr_1fr] gap-3 md:grid-cols-[minmax(0,1fr)_5rem_9rem_7rem_2.5rem] md:items-start"
              >
                <div className="col-span-2 md:col-span-1">
                  <label className="mb-1 block text-xs text-muted md:sr-only" htmlFor={`label-${row.key}`}>
                    Item
                  </label>
                  <input
                    id={`label-${row.key}`}
                    value={row.label}
                    onChange={(e) => update(row.key, { label: e.target.value })}
                    placeholder={i === 0 ? "Labour" : "Replacement part"}
                    maxLength={80}
                    aria-invalid={errors?.label ? true : undefined}
                    className={inputClass(!!errors?.label)}
                  />
                  {errors?.label ? <p className="mt-1 text-xs text-danger">{errors.label}</p> : null}
                </div>

                <div>
                  <label className="mb-1 block text-xs text-muted md:sr-only" htmlFor={`qty-${row.key}`}>
                    Qty
                  </label>
                  <input
                    id={`qty-${row.key}`}
                    value={row.quantity}
                    onChange={(e) => update(row.key, { quantity: e.target.value.replace(/\D/g, "").slice(0, 3) })}
                    inputMode="numeric"
                    aria-invalid={errors?.quantity ? true : undefined}
                    className={inputClass(!!errors?.quantity)}
                  />
                  {errors?.quantity ? <p className="mt-1 text-xs text-danger">{errors.quantity}</p> : null}
                </div>

                <div>
                  <label className="mb-1 block text-xs text-muted md:sr-only" htmlFor={`price-${row.key}`}>
                    Unit price (₦)
                  </label>
                  <input
                    id={`price-${row.key}`}
                    value={row.price}
                    onChange={(e) => update(row.key, { price: e.target.value })}
                    inputMode="decimal"
                    placeholder="8500"
                    aria-invalid={errors?.price ? true : undefined}
                    className={inputClass(!!errors?.price)}
                  />
                  {errors?.price ? <p className="mt-1 text-xs text-danger">{errors.price}</p> : null}
                </div>

                <p className="flex h-11 items-center justify-between text-sm font-medium text-body md:justify-end">
                  <span className="text-xs font-normal text-muted md:sr-only">Line total</span>
                  {line === null ? <span className="text-subtle">&mdash;</span> : formatNaira(line)}
                </p>

                <button
                  type="button"
                  onClick={() => removeRow(row.key)}
                  disabled={rows.length === 1}
                  aria-label={`Remove item ${i + 1}`}
                  className="grid size-11 place-items-center justify-self-end rounded-control text-muted hover:bg-danger-soft hover:text-danger disabled:cursor-not-allowed disabled:opacity-40 md:size-11"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>

        {fe.items ? <p className="mt-2 text-sm text-danger">{fe.items}</p> : null}

        <div className="mt-4">
          <Button variant="outline" size="sm" onClick={addRow} disabled={rows.length >= MAX_ITEMS}>
            <Plus className="size-4" aria-hidden />
            Add item
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="space-y-5">
          <div>
            <label htmlFor="discount" className="mb-2 block text-sm font-medium text-body">
              Discount in naira (optional)
            </label>
            <input
              id="discount"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              inputMode="decimal"
              placeholder="0"
              aria-invalid={fe.discount ? true : undefined}
              className={inputClass(!!fe.discount)}
            />
            {fe.discount ? <p className="mt-1.5 text-sm text-danger">{fe.discount}</p> : null}
          </div>

          <Select
            label="Valid for"
            name="validDays"
            value={String(validDays)}
            onChange={(e) => setValidDays(Number(e.target.value))}
            error={fe.validDays}
            hint={`The customer can accept it until the end of ${validUntil}.`}
          >
            {VALID_DAYS.map((days) => (
              <option key={days} value={days}>
                {days} {days === 1 ? "day" : "days"}
              </option>
            ))}
          </Select>

          <Textarea
            name="notes"
            label="Notes for the customer (optional)"
            rows={3}
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            error={fe.notes}
            hint="For example what is included, or a guarantee."
          />
        </div>

        <dl className="self-start rounded-panel bg-paper p-5 text-sm">
          <div className="flex justify-between gap-4 py-1.5">
            <dt className="text-muted">Items</dt>
            <dd className="font-medium text-body">{formatNaira(subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-4 py-1.5">
            <dt className="text-muted">Discount</dt>
            <dd className="font-medium text-body">
              {discountKobo ? `-${formatNaira(discountKobo)}` : formatNaira(0)}
            </dd>
          </div>
          <div className="mt-2 flex justify-between gap-4 border-t border-line pt-3">
            <dt className="font-semibold text-ink">Total</dt>
            <dd className="text-lg font-bold text-ink">
              {total === null ? "—" : formatNaira(Math.max(total, 0))}
            </dd>
          </div>
        </dl>
      </div>

      {liveProblem ? (
        <div className="mt-5">
          <Notice tone="warning">{liveProblem}</Notice>
        </div>
      ) : null}

      {state.error ? (
        <div className="mt-5">
          <Notice>{state.error}</Notice>
        </div>
      ) : null}

      <div className="mt-8 flex justify-end gap-3">
        <Button variant="ghost" onClick={onCancel} disabled={pending}>
          Back
        </Button>
        <Button type="submit" disabled={pending || !!liveProblem}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
          Send quote
        </Button>
      </div>
    </form>
  );
}