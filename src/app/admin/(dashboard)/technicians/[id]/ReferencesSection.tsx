"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import clsx from "clsx";
import {
  recordReferenceAction,
  type ReferenceState,
} from "@/app/admin/(dashboard)/technicians/actions";
import { ReferenceOutcomeChip } from "@/components/technicians/ReferenceOutcomeChip";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { Textarea } from "@/components/ui/Textarea";
import { formatDateTime } from "@/lib/format";
import { MIN_REFERENCES, OUTCOME_LABELS, RELATIONSHIP_LABELS } from "@/lib/trust";
import type { ReferenceOutcome, TechnicianReference } from "@/lib/types";

interface ReferencesSectionProps {
  technicianId: string;
  references: TechnicianReference[];
  // Administrators only, and only while the application is pending or rejected
  canRecord: boolean;
  // True for technicians approved before references were required
  approvedEarly: boolean;
}

const OPTIONS: { value: Exclude<ReferenceOutcome, "pending">; label: string; help: string }[] = [
  {
    value: "vouched",
    label: "Vouched",
    help: "They know this person and would trust them in a customer's home.",
  },
  {
    value: "unreachable",
    label: "Could not reach",
    help: "No answer, switched off, or a wrong number. Say what happened.",
  },
  { value: "declined", label: "Declined", help: "They would not vouch. Say what they told you." },
];

function RecordForm({
  technicianId,
  reference,
  onCancel,
  onDone,
}: {
  technicianId: string;
  reference: TechnicianReference;
  onCancel: () => void;
  onDone: (message: string) => void;
}) {
  const [state, action, pending] = useActionState<ReferenceState, FormData>(
    recordReferenceAction,
    {}
  );
  const [outcome, setOutcome] = useState<ReferenceOutcome | "">(
    reference.outcome === "pending" ? "" : reference.outcome
  );
  const [note, setNote] = useState(reference.note ?? "");

  useEffect(() => {
    if (state.success) onDone(state.success);
  }, [state.success, onDone]);

  const needsNote = outcome === "unreachable" || outcome === "declined";

  return (
    <form action={action} className="p-6">
      <input type="hidden" name="technicianId" value={technicianId} />
      <input type="hidden" name="referenceId" value={reference._id} />

      <h2 className="text-xl font-bold text-ink">Record the call with {reference.name}</h2>
      <p className="mt-2 text-muted">
        Ask how they know this person, for how long, and whether they would let them into a
        customer&apos;s home.
      </p>

      <fieldset className="mt-4 space-y-2">
        <legend className="sr-only">How did the call go</legend>

        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className={clsx(
              "flex cursor-pointer gap-3 rounded-control border-2 p-3",
              outcome === option.value ? "border-ink bg-paper" : "border-line"
            )}
          >
            <input
              type="radio"
              name="outcome"
              value={option.value}
              checked={outcome === option.value}
              onChange={() => setOutcome(option.value)}
              className="mt-1 size-4 accent-ink"
            />
            <span>
              <span className="block font-medium text-body">{option.label}</span>
              <span className="block text-sm text-muted">{option.help}</span>
            </span>
          </label>
        ))}

        {reference.outcome !== "pending" ? (
          <label
            className={clsx(
              "flex cursor-pointer gap-3 rounded-control border-2 p-3",
              outcome === "pending" ? "border-ink bg-paper" : "border-line"
            )}
          >
            <input
              type="radio"
              name="outcome"
              value="pending"
              checked={outcome === "pending"}
              onChange={() => setOutcome("pending")}
              className="mt-1 size-4 accent-ink"
            />
            <span>
              <span className="block font-medium text-body">Not called yet</span>
              <span className="block text-sm text-muted">Clear the earlier result.</span>
            </span>
          </label>
        ) : null}
      </fieldset>

      <div className="mt-4">
        <Textarea
          name="note"
          label={needsNote ? "Note (required, kept internal)" : "Note (optional, kept internal)"}
          rows={3}
          maxLength={300}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          error={state.noteError}
          hint="The technician does not see this."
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
        <Button type="submit" disabled={pending || outcome === ""}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
          Save result
        </Button>
      </div>
    </form>
  );
}

export function ReferencesSection({
  technicianId,
  references,
  canRecord,
  approvedEarly,
}: ReferencesSectionProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const handleDone = useCallback((message: string) => {
    setActiveId(null);
    setNotice(message);
  }, []);

  const active = references.find((r) => r._id === activeId);
  const vouched = references.filter((r) => r.outcome === "vouched").length;

  return (
    <div>
      {references.length > 0 ? (
        <p className="mt-2 text-sm text-muted">
          {vouched} of {MIN_REFERENCES} needed have vouched. Call each reference before you approve.
        </p>
      ) : null}

      {notice ? (
        <div className="mt-4">
          <Notice tone="info">{notice}</Notice>
        </div>
      ) : null}

      {references.length === 0 ? (
        <div className="mt-4">
          <Notice tone={approvedEarly ? "info" : "warning"}>
            {approvedEarly
              ? "This technician was approved before references were required."
              : `No references yet. The technician adds ${MIN_REFERENCES} in the app, and you will see them here.`}
          </Notice>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {references.map((ref) => {
            const phoneHidden = ref.phone.includes("*");

            return (
              <li key={ref._id} className="py-5 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-ink">{ref.name}</p>
                    <p className="text-sm text-muted">{RELATIONSHIP_LABELS[ref.relationship]}</p>
                    <p className="mt-1 text-sm">
                      {phoneHidden ? (
                        <span className="text-muted">{ref.phone}</span>
                      ) : (
                        <a
                          href={`tel:${ref.phone}`}
                          className="text-ink underline underline-offset-4"
                        >
                          {ref.phone}
                        </a>
                      )}
                    </p>
                  </div>
                  <ReferenceOutcomeChip outcome={ref.outcome} />
                </div>

                {ref.checkedAt ? (
                  <p className="mt-2 text-xs text-subtle">
                    {OUTCOME_LABELS[ref.outcome]} by {ref.checkedBy?.fullName ?? "staff"} on{" "}
                    {formatDateTime(ref.checkedAt)}
                  </p>
                ) : null}

                {ref.note ? (
                  <blockquote className="mt-2 border-l-2 border-champagne-deep pl-3 text-sm text-body">
                    {ref.note}
                  </blockquote>
                ) : null}

                {canRecord ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => {
                      setNotice("");
                      setActiveId(ref._id);
                    }}
                  >
                    {ref.outcome === "pending" ? "Record call" : "Update result"}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <Dialog
        open={active !== undefined}
        onClose={() => setActiveId(null)}
        label={active ? `Record the call with ${active.name}` : "Record call"}
      >
        {active ? (
          <RecordForm
            key={active._id}
            technicianId={technicianId}
            reference={active}
            onCancel={() => setActiveId(null)}
            onDone={handleDone}
          />
        ) : null}
      </Dialog>
    </div>
  );
}