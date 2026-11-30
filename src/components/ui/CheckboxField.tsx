import type { InputHTMLAttributes } from "react";

interface CheckboxFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  name: string;
  hint?: string;
}

export function CheckboxField({ label, name, hint, ...props }: CheckboxFieldProps) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        {...props}
        type="checkbox"
        name={name}
        className="mt-0.5 size-5 shrink-0 rounded border-2 border-line accent-ink"
      />
      <span>
        <span className="block font-medium text-body">{label}</span>
        {hint ? <span className="block text-sm text-muted">{hint}</span> : null}
      </span>
    </label>
  );
}