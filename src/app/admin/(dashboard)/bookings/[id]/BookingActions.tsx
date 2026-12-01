"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import {
  decideBookingAction,
  rescheduleBookingAction,
  type BookingDecision,
  type BookingDecisionState,
  type RescheduleState,
} from "@/app/admin/(dashboard)/bookings/actions";
import {
  withdrawQuoteAction,
  type WithdrawState,
} from "@/app/admin/(dashboard)/bookings/quote-actions";
import {
  QuoteBuilder,
  type QuotePrefill,
} from "@/app/admin/(dashboard)/bookings/[id]/QuoteBuilder";
import { BookingStatusChip } from "@/components/bookings/BookingStatusChip";
import { Button, type ButtonVariant } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { WINDOWS } from "@/lib/lagos-time";
import type { BookingStatus, BookingWindow } from "@/lib/types";

interface StatusActions {
  decisions: BookingDecision[];
  canReschedule: boolean;
  quote?: "send" | "withdraw";
}

const ACTIONS: Record<BookingStatus, StatusActions> = {
  pending_review: { decisions: ["approve", "reject"], canReschedule: true },
  awaiting_quotation: { decisions: ["cancel"], canReschedule: true, quote: "send" },
  quote_sent: { decisions: ["cancel"], canReschedule: true, quote: "withdraw" },
  awaiting_payment: { decisions: ["cancel"], canReschedule: true },
  confirmed: { decisions: ["cancel"], canReschedule: true },
  assigned: { decisions: ["cancel"], canReschedule: true },
  ongoing: { decisions: [], canReschedule: false },
  completed: { decisions: [], canReschedule: false },
  cancelled: { decisions: [], canReschedule: false },
  rejected: { decisions: [], canReschedule: false },
};

const STATE_TEXT: Record<BookingStatus, string> = {
  pending_review: "This request is waiting for a decision.",
  awaiting_quotation: "Approved. Prepare a quote and send it to the customer.",
  quote_sent: "A quote was sent. Waiting for the customer to reply.",
  awaiting_payment: "The customer accepted the quote. Waiting for payment.",
  confirmed: "Payment received. Ready to assign a technician.",
  assigned: "A technician is assigned to this job.",
  ongoing: "The job is in progress.",
  completed: "This job is complete.",
  cancelled: "This booking was cancelled.",
  rejected: "This request was declined.",
};

interface Copy {
  button: string;
  variant: ButtonVariant;
  title: string;
  body: string;
  reasonLabel?: string;
}

const COPY: Record<BookingDecision, Copy> = {
  approve: {
    button: "Approve request",
    variant: "primary",
    title: "Approve this request?",
    body: "The customer is told it was approved, and the booking moves to the quote stage.",
  },
  reject: {
    button: "Decline request",
    variant: "danger",
    title: "Decline this request?",
    body: "The customer sees your reason in the booking history, so keep it clear and polite.",
    reasonLabel: "Reason (shown to the customer)",
  },
  cancel: {
    button: "Cancel booking",
    variant: "danger",
    title: "Cancel this booking?",
    body: "The customer sees your reason in the booking history. Any open quote is closed. This cannot be undone.",
    reasonLabel: "Reason (shown to the customer)",
  },
};

interface BookingActionsProps {
  reference: string;
  status: BookingStatus;
  // Why it was declined or cancelled, if it was
  reason?: string;
  reasonBy?: string;
  currentDate: string;
  currentWindow: BookingWindow;
  minDate: string;
  maxDate: string;
  quotePrefill: QuotePrefill;
  quoteBasedOnVersion?: number;
}

type Open = BookingDecision | "reschedule" | "quote" | "withdraw" | null;

function DecisionForm({
  decision,
  reference,
  onCancel,
  onDone,
}: {
  decision: BookingDecision;
  reference: string;
  onCancel: () => void;
  onDone: (message: string) => void;
}) {
  const copy = COPY[decision];
  const [state, action, pending] = useActionState<BookingDecisionState, FormData>(
    decideBookingAction,
    {}
  );

  useEffect(() => {
    if (state.success) onDone(state.success);
  }, [state.success, onDone]);

  return (
    <form action={action} className="p-6">
      <input type="hidden" name="ref" value={reference} />
      <input type="hidden" name="decision" value={decision} />

      <h2 className="text-xl font-bold text-ink">{copy.title}</h2>
      <p className="mt-2 text-muted">{copy.body}</p>

      {copy.reasonLabel ? (
        <div className="mt-4">
          <Textarea
            name="reason"
            label={copy.reasonLabel}
            rows={4}
            maxLength={500}
            required
            error={state.reasonError}
            hint="At least 5 characters."
          />
        </div>
      ) : null}

      {state.error ? (
        <div className="mt-4">
          <Notice>{state.error}</Notice>
        </div>
      ) : null}

      <div className="mt-6 flex justify-end gap-3">
        <Button variant="ghost" onClick={onCancel} disabled={pending}>
          Back
        </Button>
        <Button type="submit" variant={copy.variant} disabled={pending}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
          {copy.button}
        </Button>
      </div>
    </form>
  );
}

function WithdrawForm({
  reference,
  onCancel,
  onDone,
}: {
  reference: string;
  onCancel: () => void;
  onDone: (message: string) => void;
}) {
  const [state, action, pending] = useActionState<WithdrawState, FormData>(withdrawQuoteAction, {});

  useEffect(() => {
    if (state.success) onDone(state.success);
  }, [state.success, onDone]);

  return (
    <form action={action} className="p-6">
      <input type="hidden" name="ref" value={reference} />

      <h2 className="text-xl font-bold text-ink">Withdraw this quote?</h2>
      <p className="mt-2 text-muted">
        Use this to fix a mistake. The customer is told the quote was withdrawn so it can be
        corrected, and the booking goes back to needing a quote.
      </p>

      <div className="mt-4">
        <Textarea
          name="reason"
          label="Reason (kept internal, the customer does not see it)"
          rows={3}
          maxLength={500}
          required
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
          Back
        </Button>
        <Button type="submit" variant="danger" disabled={pending}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
          Withdraw quote
        </Button>
      </div>
    </form>
  );
}

function RescheduleForm({
  reference,
  currentDate,
  currentWindow,
  minDate,
  maxDate,
  onCancel,
  onDone,
}: {
  reference: string;
  currentDate: string;
  currentWindow: BookingWindow;
  minDate: string;
  maxDate: string;
  onCancel: () => void;
  onDone: (message: string) => void;
}) {
  const [state, action, pending] = useActionState<RescheduleState, FormData>(
    rescheduleBookingAction,
    {}
  );
  const fe = state.fieldErrors ?? {};

  useEffect(() => {
    if (state.success) onDone(state.success);
  }, [state.success, onDone]);

  return (
    <form action={action} className="p-6">
      <input type="hidden" name="ref" value={reference} />

      <h2 className="text-xl font-bold text-ink">Reschedule this booking</h2>
      <p className="mt-2 text-muted">
        The customer sees the new date and time, and your note, in the booking history.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field
          label="New date"
          name="preferredDate"
          type="date"
          min={minDate}
          max={maxDate}
          defaultValue={currentDate}
          error={fe.preferredDate}
          required
        />
        <Select
          label="Time window"
          name="preferredWindow"
          defaultValue={currentWindow}
          error={fe.preferredWindow}
        >
          {WINDOWS.map((w) => (
            <option key={w.value} value={w.value}>
              {w.label} ({w.range})
            </option>
          ))}
        </Select>
      </div>

      <div className="mt-4">
        <Textarea
          name="note"
          label="Note for the customer (optional)"
          rows={3}
          maxLength={300}
          error={fe.note}
        />
      </div>

      {state.error ? (
        <div className="mt-4">
          <Notice>{state.error}</Notice>
        </div>
      ) : null}

      <div className="mt-6 flex justify-end gap-3">
        <Button variant="ghost" onClick={onCancel} disabled={pending}>
          Back
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
          Reschedule
        </Button>
      </div>
    </form>
  );
}

export function BookingActions({
  reference,
  status,
  reason,
  reasonBy,
  currentDate,
  currentWindow,
  minDate,
  maxDate,
  quotePrefill,
  quoteBasedOnVersion,
}: BookingActionsProps) {
  const [open, setOpen] = useState<Open>(null);
  const [notice, setNotice] = useState("");

  const handleDone = useCallback((message: string) => {
    setOpen(null);
    setNotice(message);
  }, []);

  const { decisions, canReschedule, quote } = ACTIONS[status];
  const hasActions = decisions.length > 0 || canReschedule || !!quote;

  function show(next: Open) {
    setNotice("");
    setOpen(next);
  }

  return (
    <section aria-labelledby="actions-title" className="rounded-sheet border border-line bg-paper p-6">
      <h2 id="actions-title" className="text-lg font-semibold text-ink">
        Actions
      </h2>

      <div className="mt-3">
        <BookingStatusChip status={status} />
      </div>
      <p className="mt-3 text-sm text-muted">{STATE_TEXT[status]}</p>

      {reason ? (
        <blockquote className="mt-4 border-l-2 border-champagne-deep pl-3">
          <p className="text-xs text-muted">Reason{reasonBy ? `, given by ${reasonBy}` : ""}</p>
          <p className="mt-1 text-sm text-body">{reason}</p>
        </blockquote>
      ) : null}

      {notice ? (
        <div className="mt-4">
          <Notice tone="info">{notice}</Notice>
        </div>
      ) : null}

      {hasActions ? (
        <div className="mt-6 space-y-3">
          {quote === "send" ? (
            <Button className="w-full" onClick={() => show("quote")}>
              Prepare and send quote
            </Button>
          ) : null}

          {quote === "withdraw" ? (
            <Button variant="outline" className="w-full" onClick={() => show("withdraw")}>
              Withdraw quote
            </Button>
          ) : null}

          {decisions.map((decision) => (
            <Button
              key={decision}
              variant={COPY[decision].variant}
              className="w-full"
              onClick={() => show(decision)}
            >
              {COPY[decision].button}
            </Button>
          ))}

          {canReschedule ? (
            <Button variant="outline" className="w-full" onClick={() => show("reschedule")}>
              Reschedule
            </Button>
          ) : null}
        </div>
      ) : null}

      <Dialog
        open={open !== null}
        onClose={() => setOpen(null)}
        size={open === "quote" ? "lg" : "md"}
        label={
          open === "quote"
            ? "Prepare a quote"
            : open === "withdraw"
              ? "Withdraw the quote"
              : open === "reschedule"
                ? "Reschedule booking"
                : open
                  ? COPY[open].title
                  : "Actions"
        }
      >
        {open === "approve" || open === "reject" || open === "cancel" ? (
          <DecisionForm
            key={open}
            decision={open}
            reference={reference}
            onCancel={() => setOpen(null)}
            onDone={handleDone}
          />
        ) : null}

        {open === "reschedule" ? (
          <RescheduleForm
            reference={reference}
            currentDate={currentDate}
            currentWindow={currentWindow}
            minDate={minDate}
            maxDate={maxDate}
            onCancel={() => setOpen(null)}
            onDone={handleDone}
          />
        ) : null}

        {open === "quote" ? (
          <QuoteBuilder
            reference={reference}
            prefill={quotePrefill}
            basedOnVersion={quoteBasedOnVersion}
            onCancel={() => setOpen(null)}
            onDone={handleDone}
          />
        ) : null}

        {open === "withdraw" ? (
          <WithdrawForm
            reference={reference}
            onCancel={() => setOpen(null)}
            onDone={handleDone}
          />
        ) : null}
      </Dialog>
    </section>
  );
}