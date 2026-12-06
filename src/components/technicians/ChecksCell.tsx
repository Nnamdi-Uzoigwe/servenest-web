import clsx from "clsx";
import { MIN_REFERENCES } from "@/lib/trust";
import type { TechnicianListItem } from "@/lib/types";

// The two things a reviewer looks for first, in one small cell
export function ChecksCell({ item }: { item: TechnicianListItem }) {
  const hasId = item.documents.some((doc) => doc.type === "id_card");
  const vouched = (item.references ?? []).filter((r) => r.outcome === "vouched").length;

  return (
    <div className="flex flex-col items-start gap-1">
      <span
        className={clsx(
          "rounded-full px-2.5 py-1 text-xs font-medium",
          hasId ? "bg-success-soft text-success" : "bg-warning-soft text-warning"
        )}
      >
        {hasId ? "ID uploaded" : "No ID"}
      </span>
      <span className={clsx("text-xs", vouched >= MIN_REFERENCES ? "text-success" : "text-muted")}>
        References {vouched} of {MIN_REFERENCES}
      </span>
    </div>
  );
}