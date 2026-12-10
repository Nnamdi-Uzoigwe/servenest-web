"use client";

import clsx from "clsx";
import { useActionState, useCallback, useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import {
  assignTechnicianAction,
  type AssignState,
} from "@/app/admin/(dashboard)/dispatch/actions";
import { DayStrip } from "@/components/dispatch/DayStrip";
import { FitChips } from "@/components/dispatch/FitChips";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { Textarea } from "@/components/ui/Textarea";
import { UserAvatar } from "@/components/ui/UserAvatar";
import type { Candidate, CandidatesResponse } from "@/lib/types";

const LEVEL = {
  good: { label: "Good match", dot: "bg-success", text: "text-success" },
  check: { label: "Check before assigning", dot: "bg-warning", text: "text-warning" },
  busy: { label: "Busy in this window", dot: "bg-subtle", text: "text-muted" },
} as const;

type Mode = "assign" | "reassign";

interface AssignFormProps {
  reference: string;
  candidate: Candidate;
  mode: Mode;
  onCancel: () => void;
  onDone: () => void;
}

function AssignForm({ reference, candidate, mode, onCancel, onDone }: AssignFormProps) {
  const [state, action, pending] = useActionState<AssignState, FormData>(
    assignTechnicianAction,
    {}
  );
  const [reason, setReason] = useState("");
  const [override, setOverride] = useState("");

  useEffect(() => {
    if (state.success) onDone();
  }, [state.success, onDone]);

  // The box appears for any warning, and also if the API asks for it
  const needsOverride = candidate.warnings.length > 0 || !!state.overrideError;
  const first = candidate.name.split(" ")[0];

  return (
    <form action={action} className="p-6">
      <input type="hidden" name="ref" value={reference} />
      <input type="hidden" name="technicianId" value={candidate.technicianId} />
      <input type="hidden" name="mode" value={mode} />

      <h2 className="text-xl font-bold text-ink">
        {mode === "assign" ? `Assign ${candidate.name}?` : `Move this job to ${candidate.name}?`}
      </h2>
      <p className="mt-2 text-muted">
        {mode === "assign"
          ? `${first} is put on this job, and the customer sees who is coming in their booking history.`
          : "The customer is told their technician changed. Your reason stays internal."}
      </p>

      {candidate.warnings.length > 0 ? (
        <div className="mt-4">
          <Notice tone="warning">{candidate.warnings.join(". ")}.</Notice>
        </div>
      ) : null}

      {mode === "reassign" ? (
        <div className="mt-4">
          <Textarea
            name="reason"
            label="Why is this job moving? (kept internal)"
            rows={3}
            maxLength={300}
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            error={state.reasonError}
            hint="At least 5 characters."
          />
        </div>
      ) : null}

      {needsOverride ? (
        <div className="mt-4">
          <Textarea
            name="overrideReason"
            label={`Why assign ${first} anyway? (kept internal)`}
            rows={3}
            maxLength={300}
            required
            value={override}
            onChange={(e) => setOverride(e.target.value)}
            error={state.overrideError}
            hint="At least 5 characters."
          />
        </div>
      ) : null}

      {state.error && !state.overrideError ? (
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
          {mode === "assign" ? `Assign ${first}` : `Move to ${first}`}
        </Button>
      </div>
    </form>
  );
}

interface CandidateListProps {
  reference: string;
  data: CandidatesResponse;
  mode: Mode;
}

export function CandidateList({ reference, data, mode }: CandidateListProps) {
  const [target, setTarget] = useState<Candidate | null>(null);
  const { booking, candidates } = data;

  const close = useCallback(() => setTarget(null), []);

  if (candidates.length === 0) {
    return (
      <div className="rounded-panel border border-line px-6 py-10">
        <p className="font-semibold text-ink">No technicians to show</p>
        <p className="mt-1 max-w-md text-sm text-muted">
          Only approved technicians appear here. Approve applications on the Technicians page.
        </p>
      </div>
    );
  }

  return (
    <>
      <ul className="space-y-4">
        {candidates.map((c) => {
          const level = LEVEL[c.level];

          return (
            <li
              key={c.technicianId}
              className={clsx(
                "rounded-panel border border-line bg-white p-5",
                c.level === "busy" && "bg-paper"
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <UserAvatar name={c.name} url={c.avatarUrl} size={48} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{c.name}</p>
                    <p className={clsx("flex items-center gap-1.5 text-sm", level.text)}>
                      <span className={clsx("size-2 rounded-full", level.dot)} aria-hidden />
                      {level.label}
                    </p>
                  </div>
                </div>

                {c.isCurrent ? (
                  <span className="rounded-full bg-champagne px-3 py-1.5 text-sm font-medium text-ink">
                    Current technician
                  </span>
                ) : c.level === "busy" ? (
                  <Button size="sm" variant="outline" disabled>
                    Busy
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => setTarget(c)}>
                    {mode === "assign" ? "Assign" : "Move job here"}
                  </Button>
                )}
              </div>

              <p className="mt-3 text-sm text-muted">
                {c.yearsOfExperience} {c.yearsOfExperience === 1 ? "year" : "years"} of experience,{" "}
                {c.completedJobsCount} {c.completedJobsCount === 1 ? "job" : "jobs"} done
                {c.ratingAverage > 0 ? `, rated ${c.ratingAverage.toFixed(1)}` : ""}
              </p>
              {c.specializations.length > 0 ? (
                <p className="text-sm text-subtle">{c.specializations.join(", ")}</p>
              ) : null}

              <div className="mt-3">
                <FitChips
                  acceptingJobs={c.acceptingJobs}
                  fit={c.fit}
                  category={booking.category}
                  city={booking.city}
                  state={booking.state}
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                <DayStrip day={c.day} jobWindow={booking.window} clashWith={c.conflict?.reference} />
                <p className="text-sm text-muted">
                  {c.jobsThisWeek} {c.jobsThisWeek === 1 ? "job" : "jobs"} that week
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <Dialog
        open={target !== null}
        onClose={close}
        label={target ? `Assign ${target.name}` : "Assign a technician"}
      >
        {target ? (
          <AssignForm
            key={target.technicianId}
            reference={reference}
            candidate={target}
            mode={mode}
            onCancel={close}
            onDone={close}
          />
        ) : null}
      </Dialog>
    </>
  );
}