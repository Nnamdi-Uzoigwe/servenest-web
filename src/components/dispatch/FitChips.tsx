import clsx from "clsx";
import { Check, Minus, X } from "lucide-react";
import type { Candidate } from "@/lib/types";

type Tone = "good" | "note" | "bad";

// Tailwind needs full class names written out, so each tone lists its own
const TONE: Record<Tone, string> = {
  good: "bg-success-soft text-success",
  note: "bg-warning-soft text-warning",
  bad: "bg-danger-soft text-danger",
};

const ICON = { good: Check, note: Minus, bad: X } as const;

function Chip({ tone, text }: { tone: Tone; text: string }) {
  const Icon = ICON[tone];

  return (
    <li
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        TONE[tone]
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {text}
    </li>
  );
}

interface FitChipsProps {
  fit: Candidate["fit"];
  category: string;
  city: string;
  state: string;
  // False when the technician has switched off new jobs in their app
  acceptingJobs?: boolean;
}

// The signals in words, so nobody has to read a colour: the service, the area, the hours,
// and whether the technician is taking new jobs at all
export function FitChips({ fit, category, city, state, acceptingJobs = true }: FitChipsProps) {
  const area: [Tone, string] =
    fit.area === "city"
      ? ["good", `Works in ${city}`]
      : fit.area === "state"
        ? ["note", `Works in ${state}, ${city} not listed`]
        : ["bad", `Does not work in ${state}`];

  const hours: [Tone, string] =
    fit.hours === "full"
      ? ["good", "Hours fit"]
      : fit.hours === "partial"
        ? ["note", "Part of the window"]
        : fit.hours === "unknown"
          ? ["note", "No hours set"]
          : ["bad", "Not available then"];

  return (
    <ul className="flex flex-wrap gap-2" aria-label="How well this technician fits the job">
      <Chip
        tone={fit.service ? "good" : "bad"}
        text={fit.service ? `Offers ${category}` : `Does not offer ${category}`}
      />
      <Chip tone={area[0]} text={area[1]} />
      <Chip tone={hours[0]} text={hours[1]} />
      {!acceptingJobs ? <Chip tone="bad" text="Switched off new jobs" /> : null}
    </ul>
  );
}