import { useId, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: Array<{ value: string; label: string }>;
};

/** A drop-down with a visible label. Uses the browser's own <select>, so it works with keyboard and phones. */
export function Select({ label, options, id, className, ...props }: SelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;

  return (
    // className goes on the wrapper, so a parent grid can size the whole field.
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={selectId} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={selectId}
        className="h-11 w-full rounded-lg border border-muted bg-surface px-3 text-base text-fg"
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
