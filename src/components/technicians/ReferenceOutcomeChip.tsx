import clsx from "clsx";
import { OUTCOME_LABELS } from "@/lib/trust";
import type { ReferenceOutcome } from "@/lib/types";

// Tailwind needs full class names written out, so each outcome lists its own
const STYLES: Record<ReferenceOutcome, string> = {
  pending: "bg-field text-muted",
  vouched: "bg-success-soft text-success",
  unreachable: "bg-warning-soft text-warning",
  declined: "bg-danger-soft text-danger",
};

export function ReferenceOutcomeChip({ outcome }: { outcome: ReferenceOutcome }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium",
        STYLES[outcome]
      )}
    >
      {OUTCOME_LABELS[outcome]}
    </span>
  );
}