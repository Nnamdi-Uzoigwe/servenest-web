"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { Circle, CircleCheck, LoaderCircle } from "lucide-react";
import {
  decideAction,
  type Decision,
  type DecisionState,
} from "@/app/admin/(dashboard)/technicians/actions";
import { Button, type ButtonVariant } from "@/components/ui/Button";
import { CheckboxField } from "@/components/ui/CheckboxField";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { StatusChip } from "@/components/ui/StatusChip";
import { Textarea } from "@/components/ui/Textarea";
import { MIN_REFERENCES, REJECTION_REASONS, describeRejection } from "@/lib/trust";
import type { RejectionCode, TechnicianApprovalStatus } from "@/lib/types";

interface Copy {
  button: string;
  variant: ButtonVariant;
  title: (name: string) => string;
  body: string;
}

const COPY: Record<Decision, Copy> = {
  approve: {
    button: "Approve technician",
    variant: "primary",
    title: (name) => `Approve ${name}?`,
    body: "They will be able to receive and accept jobs as soon as they open the app.",
  },
  reject: {
    button: "Reject application",
    variant: "danger",
    title: () => "Reject this application?",
    body: "Tick everything that is wrong. The technician sees it in the app and can fix it and resubmit.",
  },
  suspend: {
    button: "Suspend technician",
    variant: "danger",
    title: (name) => `Suspend ${name}?`,
    body: "They are signed out everywhere and cannot sign in or take jobs until you reactivate them.",
  },
  reactivate: {
    button: "Reactivate technician",
    variant: "primary",
    title: (name) => `Reactivate ${name}?`,
    body: "They can sign in and take jobs again.",
  },
};

const AVAILABLE: Record<TechnicianApprovalStatus, Decision[]> = {
  pending: ["approve", "reject"],
  approved: ["suspend"],
  rejected: ["approve"],
  suspended: ["reactivate"],
};

const STATE_TEXT: Record<TechnicianApprovalStatus, string> = {
  pending: "This application is waiting for a decision.",
  approved: "This technician is approved and can take jobs.",
  rejected: "This application was rejected. It can still be approved if it is fixed.",
  suspended: "This technician is suspended and cannot sign in or take jobs.",
};

interface DecisionPanelProps {
  id: string;
  name: string;
  status: TechnicianApprovalStatus;
  reason?: string;
  reasonCodes?: RejectionCode[];
  reviewedLine?: string;
  // What was checked, for approved technicians
  checkedLine?: string;
  hasId: boolean;
  vouchedNames: string[];
  canDecide: boolean;
}

interface FormProps {
  decision: Decision;
  id: string;
  name: string;
  vouchedNames: string[];
  onCancel: () => void;
  onDone: (message: string) => void;
}

function DecisionForm({ decision, id, name, vouchedNames, onCancel, onDone }: FormProps) {
  const copy = COPY[decision];
  const [state, action, pending] = useActionState<DecisionState, FormData>(decideAction, {});

  const [confirmed, setConfirmed] = useState(false);
  const [selected, setSelected] = useState<RejectionCode[]>([]);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (state.success) onDone(state.success);
  }, [state.success, onDone]);

  const toggle = (code: RejectionCode) =>
    setSelected((list) => (list.includes(code) ? list.filter((c) => c !== code) : [...list, code]));

  const blocked =
    (decision === "approve" && !confirmed) || (decision === "reject" && selected.length === 0);

  const preview = describeRejection(selected, note);

  return (
    <form action={action} className="p-6">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="decision" value={decision} />

      <h2 className="text-xl font-bold text-ink">{copy.title(name)}</h2>
      <p className="mt-2 text-muted">{copy.body}</p>

      {decision === "approve" ? (
        <>
          <div className="mt-4 rounded-control bg-paper p-4 text-sm">
            <p className="font-medium text-ink">Checked so far</p>
            <ul className="mt-2 space-y-1 text-body">
              <li>Government ID uploaded. Open it on the page to look at it.</li>
              <li>
                {vouchedNames.length} references vouched: {vouchedNames.join(", ")}
              </li>
            </ul>
          </div>

          <div className="mt-4">
            <CheckboxField
              name="idReviewed"
              label="I checked the government ID"
              hint="The name and photo match this application, and the document looks genuine."
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
          </div>
        </>
      ) : null}

      {decision === "reject" ? (
        <>
          <fieldset className="mt-4">
            <legend className="mb-2 text-sm font-medium text-body">What is wrong</legend>
            <div className="space-y-3">
              {REJECTION_REASONS.map((r) => (
                <CheckboxField
                  key={r.code}
                  name="reasons"
                  value={r.code}
                  label={r.label}
                  checked={selected.includes(r.code)}
                  onChange={() => toggle(r.code)}
                />
              ))}
            </div>
            {state.reasonsError ? (
              <p className="mt-2 text-sm text-danger">{state.reasonsError}</p>
            ) : null}
          </fieldset>

          <div className="mt-4">
            <Textarea
              name="note"
              label={selected.includes("other") ? "Note (required)" : "Note (optional)"}
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              error={state.reasonError}
            />
          </div>

          {preview ? (
            <div className="mt-4 rounded-control bg-paper p-4 text-sm">
              <p className="text-xs text-muted">What the technician will read</p>
              <p className="mt-1 text-body">{preview}</p>
            </div>
          ) : null}
        </>
      ) : null}

      {decision === "suspend" ? (
        <div className="mt-4">
          <Textarea
            name="reason"
            label="Reason (shown to the technician)"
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
          Cancel
        </Button>
        <Button type="submit" variant={copy.variant} disabled={pending || blocked}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
          {copy.button}
        </Button>
      </div>
    </form>
  );
}

function Check({ done, children }: { done: boolean; children: React.ReactNode }) {
  const Icon = done ? CircleCheck : Circle;

  return (
    <li className="flex items-start gap-2.5 text-sm">
      <Icon
        className={done ? "mt-0.5 size-4 shrink-0 text-success" : "mt-0.5 size-4 shrink-0 text-subtle"}
        aria-hidden
      />
      <span className={done ? "text-body" : "text-muted"}>{children}</span>
    </li>
  );
}

export function DecisionPanel({
  id,
  name,
  status,
  reason,
  reasonCodes,
  reviewedLine,
  checkedLine,
  hasId,
  vouchedNames,
  canDecide,
}: DecisionPanelProps) {
  const [open, setOpen] = useState<Decision | null>(null);
  const [notice, setNotice] = useState("");

  const handleDone = useCallback((message: string) => {
    setOpen(null);
    setNotice(message);
  }, []);

  const vouched = vouchedNames.length;
  const ready = hasId && vouched >= MIN_REFERENCES;
  const reviewing = status === "pending" || status === "rejected";

  return (
    <section aria-labelledby="decision-title" className="rounded-sheet border border-line bg-paper p-6">
      <h2 id="decision-title" className="text-lg font-semibold text-ink">
        Decision
      </h2>

      <div className="mt-3">
        <StatusChip status={status} />
      </div>
      <p className="mt-3 text-sm text-muted">{STATE_TEXT[status]}</p>

      {reviewing ? (
        <div className="mt-5">
          <p className="text-sm font-medium text-ink">Before approving</p>
          <ul className="mt-2 space-y-2">
            <Check done={hasId}>
              {hasId ? "Government ID uploaded" : "Government ID not uploaded yet"}
            </Check>
            <Check done={vouched >= MIN_REFERENCES}>
              References vouched: {vouched} of {MIN_REFERENCES}
            </Check>
          </ul>
        </div>
      ) : null}

      {status === "approved" && checkedLine ? (
        <div className="mt-5 rounded-control bg-white p-4">
          <p className="text-xs text-muted">What was checked</p>
          <p className="mt-1 text-sm text-body">{checkedLine}</p>
        </div>
      ) : null}

      {reason ? (
        <blockquote className="mt-4 border-l-2 border-champagne-deep pl-3">
          <p className="text-xs text-muted">Reason given</p>
          {reasonCodes && reasonCodes.filter((c) => c !== "other").length > 0 ? (
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm text-body">
              {REJECTION_REASONS.filter((r) => r.code !== "other" && reasonCodes.includes(r.code)).map(
                (r) => (
                  <li key={r.code}>{r.label}</li>
                )
              )}
            </ul>
          ) : null}
          <p className="mt-1 text-sm text-body">{reason}</p>
        </blockquote>
      ) : null}

      {reviewedLine ? <p className="mt-3 text-xs text-subtle">{reviewedLine}</p> : null}

      {notice ? (
        <div className="mt-4">
          <Notice tone="info">{notice}</Notice>
        </div>
      ) : null}

      {canDecide ? (
        <div className="mt-6 space-y-3">
          {AVAILABLE[status].map((decision) => (
            <Button
              key={decision}
              variant={COPY[decision].variant}
              className="w-full"
              disabled={decision === "approve" && !ready}
              onClick={() => {
                setNotice("");
                setOpen(decision);
              }}
            >
              {COPY[decision].button}
            </Button>
          ))}

          {reviewing && !ready ? (
            <p className="text-xs text-muted">
              Approval unlocks when a government ID is uploaded and {MIN_REFERENCES} references have been
              called and vouched.
            </p>
          ) : null}
        </div>
      ) : (
        <div className="mt-6">
          <Notice tone="info">
            Only administrators can approve, reject or suspend technicians.
          </Notice>
        </div>
      )}

      <Dialog
        open={open !== null}
        onClose={() => setOpen(null)}
        label={open ? COPY[open].title(name) : "Decision"}
      >
        {open ? (
          <DecisionForm
            key={open}
            decision={open}
            id={id}
            name={name}
            vouchedNames={vouchedNames}
            onCancel={() => setOpen(null)}
            onDone={handleDone}
          />
        ) : null}
      </Dialog>
    </section>
  );
}