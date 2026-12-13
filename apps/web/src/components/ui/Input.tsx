import { useId, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
};

/**
 * A text field that always has a visible label (needed for accessibility).
 * The hint or error text is linked to the field with aria-describedby,
 * so screen readers read it out together with the label.
 */
export function Input({ label, hint, error, id, className, ...props }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={cn(
          "h-11 rounded-full border bg-surface px-3 text-base text-fg placeholder:text-muted",
          // The field edge needs 3:1 contrast to be visible, so it uses the muted colour.
          error ? "border-danger" : "border-muted",
          className,
        )}
        {...props}
      />
      {message && (
        <p id={messageId} className={cn("text-sm", error ? "text-danger" : "text-muted")}>
          {message}
        </p>
      )}
    </div>
  );
}
