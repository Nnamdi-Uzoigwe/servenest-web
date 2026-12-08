import clsx from "clsx";
import { formatDateTime } from "@/lib/format";
import type { AssignmentEvent, AssignmentTechnicianRef } from "@/lib/types";

const name = (tech?: AssignmentTechnicianRef | null) => tech?.user?.fullName ?? "a technician";

function describe(event: AssignmentEvent) {
  switch (event.type) {
    case "assigned":
      return { label: `Assigned to ${name(event.technician)}`, dot: "bg-success" };
    case "reassigned":
      return {
        label: `Moved from ${name(event.previousTechnician)} to ${name(event.technician)}`,
        dot: "bg-brass",
      };
    case "unassigned":
      return { label: `Removed ${name(event.technician)}`, dot: "bg-subtle" };
    case "declined":
      return { label: `${name(event.technician)} declined the job`, dot: "bg-danger" };
  }
}

// Staff only. Who was put on the job, who moved it, and why.
export function AssignmentLog({ events }: { events: AssignmentEvent[] }) {
  return (
    <ol>
      {events.map((event, i) => {
        const { label, dot } = describe(event);

        return (
          <li key={`${event.at}-${i}`} className="relative pb-6 pl-7 last:pb-0">
            {i < events.length - 1 ? (
              <span className="absolute bottom-0 left-1.25 top-5 w-0.5 bg-line" aria-hidden />
            ) : null}
            <span className={clsx("absolute left-0 top-1.5 size-3 rounded-full", dot)} aria-hidden />

            <p className="text-body">
              <span className="font-medium text-ink">{label}</span>{" "}
              <span className="text-muted">by {event.by?.fullName ?? "the system"}</span>
            </p>
            <p className="text-sm text-subtle">{formatDateTime(event.at)}</p>

            {event.override ? (
              <blockquote className="mt-2 border-l-2 border-champagne-deep pl-3 text-sm text-body">
                <span className="block text-xs text-muted">Assigned despite a mismatch, because</span>
                {event.override}
              </blockquote>
            ) : null}

            {event.note ? (
              <blockquote className="mt-2 border-l-2 border-champagne-deep pl-3 text-sm text-body">
                <span className="block text-xs text-muted">Reason, kept internal</span>
                {event.note}
              </blockquote>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}