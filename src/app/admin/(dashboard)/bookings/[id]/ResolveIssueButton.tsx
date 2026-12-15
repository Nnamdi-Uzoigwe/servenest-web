"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import {
  resolveIssueAction,
  type ResolveState,
} from "@/app/admin/(dashboard)/bookings/[id]/job-actions";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { Textarea } from "@/components/ui/Textarea";

function ResolveForm({
  reference,
  issueId,
  onCancel,
  onDone,
}: {
  reference: string;
  issueId: string;
  onCancel: () => void;
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState<ResolveState, FormData>(resolveIssueAction, {});
  const [resolution, setResolution] = useState("");

  useEffect(() => {
    if (state.success) onDone();
  }, [state.success, onDone]);

  return (
    <form action={action} className="p-6">
      <input type="hidden" name="ref" value={reference} />
      <input type="hidden" name="issueId" value={issueId} />

      <h2 className="text-xl font-bold text-ink">Mark this problem as followed up?</h2>
      <p className="mt-2 text-muted">
        Say what you did, for example that you called the customer or approved the extra work. The
        technician sees that the team followed up, but not your note. The customer sees nothing.
      </p>

      <div className="mt-4">
        <Textarea
          name="resolution"
          label="What did you do? (kept internal)"
          rows={3}
          maxLength={500}
          required
          value={resolution}
          onChange={(e) => setResolution(e.target.value)}
          error={state.resolutionError}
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
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
          Mark followed up
        </Button>
      </div>
    </form>
  );
}

export function ResolveIssueButton({
  reference,
  issueId,
}: {
  reference: string;
  issueId: string;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <Button variant="outline" size="sm" className="mt-3" onClick={() => setOpen(true)}>
        Mark followed up
      </Button>

      <Dialog open={open} onClose={close} label="Mark this problem as followed up">
        {open ? (
          <ResolveForm reference={reference} issueId={issueId} onCancel={close} onDone={close} />
        ) : null}
      </Dialog>
    </>
  );
}