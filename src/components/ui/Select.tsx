import clsx from "clsx";
import { ChevronDown } from "lucide-react";
import type { ReactNode, SelectHTMLAttributes } from "react";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  // For filter bars, where the label would only add noise
  hideLabel?: boolean;
  compact?: boolean;
  children: ReactNode;
}

export function Select({
  label,
  name,
  error,
  hint,
  hideLabel,
  compact,
  className,
  children,
  ...props
}: SelectProps) {
  const describedBy = error ? `${name}-error` : hint ? `${name}-hint` : undefined;

  return (
    <div>
      <label
        htmlFor={name}
        className={clsx("mb-2 block text-sm font-medium text-body", hideLabel && "sr-only")}
      >
        {label}
      </label>

      <div className="relative">
        <select
          {...props}
          id={name}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={clsx(
            "w-full appearance-none rounded-control border-2 bg-field pl-4 pr-10 text-body outline-none focus:bg-white disabled:opacity-60",
            compact ? "h-10 text-sm" : "h-12 text-base",
            error ? "border-danger" : "border-transparent focus:border-ink",
            className
          )}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-muted"
          aria-hidden
        />
      </div>

      {error ? (
        <p id={`${name}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${name}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}