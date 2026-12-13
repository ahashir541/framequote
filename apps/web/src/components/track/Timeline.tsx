import { FLOW, STAGE_LABELS, type OrderStage } from "@/lib/client-api";
import { cn } from "@/lib/cn";

export type TimelineEntry = { stage: OrderStage; at: string };

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" });
}

/** The 6 steps of an order. Finished steps show their date; the current step is highlighted. */
export function Timeline({ timeline }: { timeline: TimelineEntry[] }) {
  // The current step is the last normal stage reached. "On hold" and "cancelled" are not steps.
  const current = timeline.filter((entry) => FLOW.includes(entry.stage)).at(-1)?.stage ?? FLOW[0];
  const currentIndex = FLOW.indexOf(current);

  return (
    <ol className="mt-5">
      {FLOW.map((stage, index) => {
        const entry = timeline.find((item) => item.stage === stage);
        const isCurrent = index === currentIndex;
        const isDone = index < currentIndex;
        const isLast = index === FLOW.length - 1;

        return (
          <li key={stage} aria-current={isCurrent ? "step" : undefined} className="relative flex gap-4 pb-6 last:pb-0">
            {/* The line down to the next step */}
            {!isLast && (
              <span aria-hidden="true" className={cn("absolute top-7 bottom-0 left-3.5 w-0.5 -translate-x-1/2", isDone ? "bg-primary" : "bg-border")} />
            )}
            <span
              aria-hidden="true"
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full border-2 text-xs font-semibold",
                isDone && "border-primary bg-primary text-primary-fg",
                isCurrent && "border-primary bg-surface text-primary ring-4 ring-primary/20",
                !isDone && !isCurrent && "border-border bg-surface text-muted",
              )}
            >
              {isDone ? "✓" : index + 1}
            </span>
            <div>
              <p className={isCurrent ? "font-semibold text-primary" : isDone ? "font-medium" : "text-muted"}>
                {STAGE_LABELS[stage]}
                {isDone && <span className="sr-only"> (done)</span>}
              </p>
              {entry && <p className="text-sm text-muted">{formatDate(entry.at)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
