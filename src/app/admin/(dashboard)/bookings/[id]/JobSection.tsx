import clsx from "clsx";
import {
  DocumentGallery,
  type GalleryDocument,
} from "@/app/admin/(dashboard)/technicians/[id]/DocumentGallery";
import { ResolveIssueButton } from "@/app/admin/(dashboard)/bookings/[id]/ResolveIssueButton";
import { Notice } from "@/components/ui/Notice";
import { formatDateTime } from "@/lib/format";
import type { BookingJob } from "@/lib/types";

const minutesBetween = (from?: string, to?: string) =>
  from && to ? Math.max(0, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60000)) : null;

function span(minutes: number): string {
  if (minutes < 1) return "under a minute";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? (m > 0 ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
}

interface JobSectionProps {
  reference: string;
  job: BookingJob;
  assignedAt?: string;
}

// What the technician recorded: when each step happened, the photos, and any problem they raised
export function JobSection({ reference, job, assignedAt }: JobSectionProps) {
  const steps: { label: string; at?: string }[] = [
    { label: "Assigned", at: assignedAt },
    { label: "Accepted", at: job.acceptedAt },
    { label: "Set off", at: job.onTheWayAt },
    { label: "Arrived", at: job.arrivedAt },
    { label: "Started work", at: job.startedAt },
    { label: "Completed", at: job.completedAt },
  ];

  const legs = [
    { label: "Travel", minutes: minutesBetween(job.onTheWayAt, job.arrivedAt) },
    { label: "Waiting to start", minutes: minutesBetween(job.arrivedAt, job.startedAt) },
    { label: "Work", minutes: minutesBetween(job.startedAt, job.completedAt) },
  ].filter((leg): leg is { label: string; minutes: number } => leg.minutes !== null);

  const before = job.photos.filter((p) => p.kind === "before");
  const after = job.photos.filter((p) => p.kind === "after");

  // Before photos first, then after
  const gallery: GalleryDocument[] = [...before, ...after].map((photo) => {
    const label = photo.kind === "before" ? "Before" : "After";
    return {
      id: photo._id,
      url: photo.url,
      label,
      name: `${label} photo`,
      uploaded: formatDateTime(photo.at),
    };
  });

  const open = job.issues.filter((i) => !i.resolvedAt);

  return (
    <section aria-labelledby="job-title" className="border-t border-line pt-6">
      <h2 id="job-title" className="text-xl font-semibold text-ink">
        Job
      </h2>

      {open.length > 0 ? (
        <div className="mt-4">
          <Notice tone="warning">
            The technician flagged {open.length === 1 ? "a problem" : `${open.length} problems`}. Call the
            customer or the technician, then mark it as followed up below.
          </Notice>
        </div>
      ) : null}

      <ol className="mt-5">
        {steps.map((step, i) => (
          <li key={step.label} className="relative pb-5 pl-7 last:pb-0">
            {i < steps.length - 1 ? (
              <span className="absolute bottom-0 left-1.25 top-5 w-0.5 bg-line" aria-hidden />
            ) : null}
            <span
              className={clsx(
                "absolute left-0 top-1.5 size-3 rounded-full",
                step.at ? "bg-ink" : "border-2 border-line bg-white"
              )}
              aria-hidden
            />
            <p className={step.at ? "font-medium text-ink" : "text-subtle"}>{step.label}</p>
            <p className="text-sm text-muted">{step.at ? formatDateTime(step.at) : "Not yet"}</p>
          </li>
        ))}
      </ol>

      {legs.length > 0 ? (
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2 rounded-control bg-paper px-4 py-3 text-sm">
          {legs.map((leg) => (
            <div key={leg.label}>
              <dt className="text-muted">{leg.label}</dt>
              <dd className="font-medium text-ink">{span(leg.minutes)}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {job.summary ? (
        <div className="mt-6">
          <h3 className="text-sm font-medium text-muted">What the technician did</h3>
          <blockquote className="mt-2 border-l-2 border-champagne-deep pl-3 text-body">
            {job.summary}
          </blockquote>
        </div>
      ) : null}

      <div className="mt-6">
        <h3 className="text-sm font-medium text-muted">
          Photos, {before.length} before and {after.length} after
        </h3>
        {gallery.length > 0 ? (
          <div className="mt-3">
            <DocumentGallery documents={gallery} />
          </div>
        ) : (
          <p className="mt-2 text-muted">No photos yet.</p>
        )}
      </div>

      {job.notes.length > 0 ? (
        <div className="mt-6">
          <h3 className="text-sm font-medium text-muted">Notes</h3>
          <ul className="mt-2 space-y-3">
            {job.notes.map((note) => (
              <li key={note._id} className="border-l-2 border-champagne-deep pl-3">
                <p className="text-body">{note.text}</p>
                <p className="text-xs text-subtle">{formatDateTime(note.at)}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {job.issues.length > 0 ? (
        <div className="mt-6">
          <h3 className="text-sm font-medium text-muted">Problems flagged</h3>
          <ul className="mt-3 space-y-3">
            {job.issues.map((issue) => (
              <li key={issue._id} className="rounded-control border border-line p-4">
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={clsx(
                      "rounded-full px-2.5 py-1 text-xs font-medium",
                      issue.resolvedAt
                        ? "bg-success-soft text-success"
                        : "bg-warning-soft text-warning"
                    )}
                  >
                    {issue.resolvedAt ? "Followed up" : "Open"}
                  </span>
                  <span className="text-xs text-subtle">{formatDateTime(issue.at)}</span>
                </div>

                <p className="mt-2 text-body">{issue.note}</p>

                {issue.resolvedAt ? (
                  <blockquote className="mt-3 border-l-2 border-champagne-deep pl-3 text-sm text-body">
                    <span className="block text-xs text-muted">
                      Followed up by {issue.resolvedBy?.fullName ?? "staff"} on{" "}
                      {formatDateTime(issue.resolvedAt)}
                    </span>
                    {issue.resolution}
                  </blockquote>
                ) : (
                  <ResolveIssueButton reference={reference} issueId={issue._id} />
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}