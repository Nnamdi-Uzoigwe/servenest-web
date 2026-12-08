"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import {
  confirmManuallyAction,
  type ReasonState,
} from "@/app/admin/(dashboard)/dispatch/actions";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { Textarea } from "@/components/ui/Textarea";

function ConfirmForm({
  reference,
  onCancel,
  onDone,
}: {
  reference: string;
  onCancel: () => void;
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState<ReasonState, FormData>(
    confirmManuallyAction,
    {}
  );
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (state.success) onDone();
  }, [state.success, onDone]);

  return (
    <form action={action} className="p-6">
      <input type="hidden" name="ref" value={reference} />

      <h2 className="text-xl font-bold text-ink">Confirm without online payment?</h2>
      <p className="mt-2 text-muted">
        Only do this after you have seen the payment, for example a transfer receipt or cash received.
        The booking moves to Confirmed and appears in Dispatch.
      </p>

      <div className="mt-4">
        <Textarea
          name="reason"
          label="How was it paid? (kept internal)"
          rows={3}
          maxLength={300}
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          error={state.reasonError}
          hint="For example: bank transfer, receipt checked. At least 5 characters."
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
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
          Confirm booking
        </Button>
      </div>
    </form>
  );
}

// Shown while a booking waits for payment. Online payment arrives in a later step.
export function ConfirmManuallyPanel({
  reference,
  canConfirm,
}: {
  reference: string;
  canConfirm: boolean;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <section
      aria-labelledby="payment-title"
      className="rounded-sheet border border-line bg-white p-6"
    >
      <h2 id="payment-title" className="text-lg font-semibold text-ink">
        Payment
      </h2>
      <p className="mt-2 text-sm text-muted">
        Online payment is not built yet. If the customer paid another way, an administrator can confirm
        the booking so it can be assigned to a technician.
      </p>

      {canConfirm ? (
        <Button className="mt-4 w-full" variant="outline" onClick={() => setOpen(true)}>
          Confirm manually
        </Button>
      ) : (
        <div className="mt-4">
          <Notice tone="info">Only administrators can confirm a booking without online payment.</Notice>
        </div>
      )}

      <Dialog open={open} onClose={close} label="Confirm without online payment">
        {open ? <ConfirmForm reference={reference} onCancel={close} onDone={close} /> : null}
      </Dialog>
    </section>
  );
}