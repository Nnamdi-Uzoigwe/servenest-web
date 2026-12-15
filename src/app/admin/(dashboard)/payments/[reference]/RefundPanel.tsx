"use client";

import clsx from "clsx";
import { useActionState, useCallback, useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import {
  refundAction,
  syncRefundAction,
  type RefundState,
  type SyncState,
} from "@/app/admin/(dashboard)/payments/actions";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { Textarea } from "@/components/ui/Textarea";
import { formatKobo } from "@/lib/kobo";

interface RefundFormProps {
  reference: string;
  remaining: number;
  offline: boolean;
  onCancel: () => void;
  onDone: (state: RefundState) => void;
}

function RefundForm({ reference, remaining, offline, onCancel, onDone }: RefundFormProps) {
  const [state, action, pending] = useActionState<RefundState, FormData>(refundAction, {});
  const [mode, setMode] = useState<"full" | "part">("full");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (state.success) onDone(state);
  }, [state, onDone]);

  return (
    <form action={action} className="p-6">
      <input type="hidden" name="reference" value={reference} />

      <h2 className="text-xl font-bold text-ink">
        {offline ? "Record a refund?" : "Refund this payment?"}
      </h2>
      <p className="mt-2 text-muted">
        {offline
          ? "This payment was made outside Paystack, so no money moves from here. Record it only after you have sent the money back."
          : "The money goes back to the customer's card or bank through Paystack. Your reason stays internal, and the customer is not shown it."}
      </p>

      <fieldset className="mt-4 space-y-2">
        <legend className="sr-only">How much to refund</legend>

        {(
          [
            ["full", `Everything left, ${formatKobo(remaining)}`],
            ["part", "Part of it"],
          ] as const
        ).map(([value, label]) => (
          <label
            key={value}
            className={clsx(
              "flex cursor-pointer items-center gap-3 rounded-control border-2 p-3",
              mode === value ? "border-ink bg-paper" : "border-line"
            )}
          >
            <input
              type="radio"
              name="mode"
              value={value}
              checked={mode === value}
              onChange={() => setMode(value)}
              className="size-4 accent-ink"
            />
            <span className="font-medium text-body">{label}</span>
          </label>
        ))}
      </fieldset>

      {mode === "part" ? (
        <div className="mt-3">
          <label htmlFor="refund-amount" className="mb-1.5 block text-sm font-medium text-body">
            Amount in naira (up to {formatKobo(remaining)})
          </label>
          <input
            id="refund-amount"
            name="amount"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="5000"
            className="h-12 w-full rounded-control border-2 border-transparent bg-field px-4 outline-none placeholder:text-subtle focus:border-ink focus:bg-white"
          />
          {state.amountError ? <p className="mt-1.5 text-sm text-danger">{state.amountError}</p> : null}
        </div>
      ) : null}

      <div className="mt-4">
        <Textarea
          name="reason"
          label="Why? (kept internal)"
          rows={3}
          maxLength={300}
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          error={state.reasonError}
          hint="At least 5 characters."
        />
      </div>

      {state.error ? (
        <div className="mt-4">
          <Notice>{state.error}</Notice>
        </div>
      ) : null}

      <div className="mt-6 flex justify-end gap-3">
        <Button variant="ghost" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" variant="danger" disabled={pending}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
          {offline ? "Record refund" : "Refund"}
        </Button>
      </div>
    </form>
  );
}

interface RefundPanelProps {
  reference: string;
  // Whole kobo that can still be refunded
  remaining: number;
  offline: boolean;
}

export function RefundPanel({ reference, remaining, offline }: RefundPanelProps) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<RefundState | null>(null);
  const close = useCallback(() => setOpen(false), []);

  const handleDone = useCallback((state: RefundState) => {
    setOpen(false);
    setDone(state);
  }, []);

  return (
    <div>
      {done?.warning ? (
        <div className="mb-3">
          <Notice tone="warning">{done.warning}</Notice>
        </div>
      ) : done?.success ? (
        <div className="mb-3">
          <Notice tone="info">{done.success}</Notice>
        </div>
      ) : null}

      <Button
        variant="outline"
        onClick={() => {
          setDone(null);
          setOpen(true);
        }}
      >
        {offline ? "Record a refund" : "Refund"}
      </Button>

      <Dialog open={open} onClose={close} label="Refund this payment">
        {open ? (
          <RefundForm
            reference={reference}
            remaining={remaining}
            offline={offline}
            onCancel={close}
            onDone={handleDone}
          />
        ) : null}
      </Dialog>
    </div>
  );
}

export function SyncRefundButton({ reference, refundId }: { reference: string; refundId: string }) {
  const [state, action, pending] = useActionState<SyncState, FormData>(syncRefundAction, {});

  return (
    <form action={action} className="mt-3">
      <input type="hidden" name="reference" value={reference} />
      <input type="hidden" name="refundId" value={refundId} />

      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
        Check with Paystack
      </Button>

      {state.error ? <p className="mt-2 text-sm text-danger">{state.error}</p> : null}
      {state.success ? <p className="mt-2 text-sm text-muted">{state.success}</p> : null}
    </form>
  );
}