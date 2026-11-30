"use client";

import clsx from "clsx";
import { useOptimistic, useState, useTransition } from "react";

interface ToggleSwitchProps {
  checked: boolean;
  // Read out by screen readers, for example "Visible in the app"
  label: string;
  disabled?: boolean;
  onChange: (value: boolean) => Promise<{ error?: string }>;
}

// Flips straight away, then settles on whatever the server says. If saving fails it flips back.
export function ToggleSwitch({ checked, label, disabled, onChange }: ToggleSwitchProps) {
  const [optimistic, setOptimistic] = useOptimistic(checked);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function toggle() {
    const next = !optimistic;
    setError("");

    startTransition(async () => {
      setOptimistic(next);
      const result = await onChange(next);
      if (result.error) setError(result.error);
    });
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={optimistic}
        aria-label={label}
        disabled={disabled || pending}
        onClick={toggle}
        className={clsx(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60",
          optimistic ? "bg-ink" : "bg-champagne-deep"
        )}
      >
        <span
          className={clsx(
            "absolute left-0.5 top-0.5 size-5 rounded-full bg-white transition-transform",
            optimistic && "translate-x-5"
          )}
        />
      </button>

      {error ? (
        <span role="alert" className="max-w-44 text-xs text-danger">
          {error}
        </span>
      ) : null}
    </span>
  );
}