import clsx from "clsx";
import { formatDateTime } from "@/lib/format";
import { OUTCOME_LABELS, REJECTION_REASONS } from "@/lib/trust";
import type { AuditLogItem, ReferenceOutcome } from "@/lib/types";

const ACTIONS: Record<string, { label: string; dot: string }> = {
  "technician.approved": { label: "Approved", dot: "bg-success" },
  "technician.rejected": { label: "Rejected", dot: "bg-danger" },
  "technician.suspended": { label: "Suspended", dot: "bg-brass" },
  "technician.reactivated": { label: "Reactivated", dot: "bg-success" },
  "technician.resubmitted": { label: "Resubmitted the application", dot: "bg-warning" },
  "technician.reference_checked": { label: "Reference call recorded", dot: "bg-brass" },
};

interface Event {
  id: string;
  label: string;
  dot: string;
  by: string;
  at: string;
  detail?: string;
  quote?: string;
}

// The extra line under an event, depending on what happened
function describe(item: AuditLogItem): Pick<Event, "detail" | "quote"> {
  const m = item.metadata;
  if (!m) return {};

  if (item.action === "technician.reference_checked") {
    const outcome = OUTCOME_LABELS[m.outcome as ReferenceOutcome] ?? m.outcome ?? "";
    return { detail: `${m.referenceName ?? "A reference"}: ${outcome}` };
  }

  if (item.action === "technician.approved" && typeof m.referencesVouched === "number") {
    return { detail: `ID reviewed, ${m.referencesVouched} references vouched` };
  }

  if (item.action === "technician.rejected") {
    const labels = (m.reasons ?? [])
      .filter((code) => code !== "other")
      .map((code) => REJECTION_REASONS.find((r) => r.code === code)?.label ?? code);

    return { detail: labels.length > 0 ? labels.join(", ") : undefined, quote: m.note ?? m.reason };
  }

  return { quote: m.reason };
}

export function History({ items, appliedAt }: { items: AuditLogItem[]; appliedAt: string }) {
  // The API returns newest first, and the application itself is the oldest event
  const events: Event[] = [
    ...items.map((item) => ({
      id: item._id,
      label: ACTIONS[item.action]?.label ?? item.action,
      dot: ACTIONS[item.action]?.dot ?? "bg-subtle",
      by: item.actor?.fullName ?? "Unknown",
      at: item.createdAt,
      ...describe(item),
    })),
    { id: "applied", label: "Applied", dot: "bg-subtle", by: "the technician", at: appliedAt },
  ];

  return (
    <ol>
      {events.map((event, i) => (
        <li key={event.id} className="relative pb-6 pl-7 last:pb-0">
          {i < events.length - 1 ? (
            <span className="absolute bottom-0 left-1.25 top-5 w-0.5 bg-line" aria-hidden />
          ) : null}
          <span
            className={clsx("absolute left-0 top-1.5 size-3 rounded-full", event.dot)}
            aria-hidden
          />

          <p className="text-body">
            <span className="font-medium text-ink">{event.label}</span>{" "}
            <span className="text-muted">by {event.by}</span>
          </p>
          <p className="text-sm text-subtle">{formatDateTime(event.at)}</p>

          {event.detail ? <p className="mt-1 text-sm text-body">{event.detail}</p> : null}

          {event.quote ? (
            <blockquote className="mt-2 border-l-2 border-champagne-deep pl-3 text-sm text-body">
              {event.quote}
            </blockquote>
          ) : null}
        </li>
      ))}
    </ol>
  );
}