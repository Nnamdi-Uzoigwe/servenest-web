"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import {
  unassignAction,
  type ReasonState,
} from "@/app/admin/(dashboard)/dispatch/actions";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { Textarea } from "@/components/ui/Textarea";
import { UserAvatar } from "@/components/ui/UserAvatar";

interface AssignedPanelProps {
  reference: string;
  name: string;
  phone?: string;
  avatarUrl?: string;
  meta: string;
  assignedLine: string;
}

function UnassignForm({
  reference,
  name,
  onCancel,
  onDone,
}: {
  reference: string;
  name: string;
  onCancel: () => void;
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState<ReasonState, FormData>(unassignAction, {});
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (state.success) onDone();
  }, [state.success, onDone]);

  return (
    <form action={action} className="p-6">
      <input type="hidden" name="ref" value={reference} />

      <h2 className="text-xl font-bold text-ink">Remove {name} from this job?</h2>
      <p className="mt-2 text-muted">
        The job goes back to the queue and {name.split(" ")[0]} is free that day again. The customer is
        only told that we are finding them a technician. Your reason stays internal.
      </p>

      <div className="mt-4">
        <Textarea
          name="reason"
          label="Reason (kept internal)"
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
          Remove technician
        </Button>
      </div>
    </form>
  );
}

export function AssignedPanel({
  reference,
  name,
  phone,
  avatarUrl,
  meta,
  assignedLine,
}: AssignedPanelProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <section
      aria-label="The assigned technician"
      className="rounded-panel border-2 border-ink bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar name={name} url={avatarUrl} size={56} />
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-ink">{name}</p>
            {phone ? (
              <a href={`tel:${phone}`} className="text-sm text-ink underline underline-offset-4">
                {phone}
              </a>
            ) : null}
            <p className="text-sm text-muted">{meta}</p>
            <p className="text-xs text-subtle">{assignedLine}</p>
          </div>
        </div>

        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          Remove technician
        </Button>
      </div>

      <Dialog open={open} onClose={close} label={`Remove ${name} from this job`}>
        {open ? (
          <UnassignForm reference={reference} name={name} onCancel={close} onDone={close} />
        ) : null}
      </Dialog>
    </section>
  );
}