import clsx from "clsx";
import type { InputHTMLAttributes, ReactNode } from "react";

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  // Sits inside the left edge, for example a currency sign
  leading?: ReactNode;
  // Sits inside the right edge, for example a unit or a show password button
  trailing?: ReactNode;
}

export function Field({
  label,
  name,
  error,
  hint,
  leading,
  trailing,
  className,
  ...props
}: FieldProps) {
  const describedBy = error ? `${name}-error` : hint ? `${name}-hint` : undefined;

  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-medium text-body">
        {label}
      </label>

      <div className="relative">
        {leading ? (
          <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted">
            {leading}
          </span>
        ) : null}

        <input
          {...props}
          id={name}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={clsx(
            "h-12 w-full rounded-control border-2 bg-field px-4 text-base text-body outline-none placeholder:text-subtle focus:bg-white disabled:opacity-60",
            error ? "border-danger" : "border-transparent focus:border-ink",
            leading && "pl-10",
            trailing && "pr-12",
            className
          )}
        />

        {trailing ? (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3">{trailing}</div>
        ) : null}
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