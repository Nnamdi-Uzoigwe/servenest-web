import clsx from "clsx";
import type { BookingWindow } from "@/lib/types";

const SEGMENTS: { key: BookingWindow; label: string }[] = [
  { key: "morning", label: "Morning" },
  { key: "afternoon", label: "Afternoon" },
  { key: "evening", label: "Evening" },
];

interface DayStripProps {
  day: Record<BookingWindow, boolean>;
  // The window the job needs, drawn with an outline
  jobWindow: BookingWindow;
  // The booking that already holds the job's window, if any
  clashWith?: string;
}

// The technician's day in three slots, so a free technician is obvious at a glance
export function DayStrip({ day, jobWindow, clashWith }: DayStripProps) {
  return (
    <ul className="flex gap-1.5" aria-label="Which time windows are already taken that day">
      {SEGMENTS.map(({ key, label }) => {
        const taken = day[key];
        const isJob = key === jobWindow;

        return (
          <li
            key={key}
            className={clsx(
              "min-w-24 rounded-control px-3 py-1.5 text-center text-xs",
              taken
                ? isJob
                  ? "bg-danger-soft text-danger"
                  : "bg-ink text-champagne"
                : "bg-field text-muted",
              isJob && "ring-2 ring-ink"
            )}
          >
            <span className="block font-medium">{label}</span>
            <span className="block">{taken ? (isJob && clashWith ? clashWith : "Taken") : "Free"}</span>
          </li>
        );
      })}
    </ul>
  );
}