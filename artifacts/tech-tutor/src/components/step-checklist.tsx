import { useState, useEffect } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { readAllStepDone, writeStepDone } from "@/lib/step-checklist-storage";

type StepChecklistProps = {
  steps: string[];
  storageKey: string;
  className?: string;
};

export function StepChecklist({ steps, storageKey, className }: StepChecklistProps) {
  const [done, setDone] = useState<boolean[]>(() => readAllStepDone(storageKey, steps.length));

  useEffect(() => {
    setDone(readAllStepDone(storageKey, steps.length));
  }, [storageKey, steps.length]);

  const toggle = (index: number) => {
    const next = !done[index];
    writeStepDone(storageKey, index, next);
    setDone((prev) => {
      const copy = [...prev];
      copy[index] = next;
      return copy;
    });
  };

  return (
    <ol className={cn("not-prose space-y-3 my-4 list-none p-0", className)} aria-label="Steps">
      {steps.map((step, index) => {
        const isDone = done[index];
        return (
          <li key={index}>
            <button
              type="button"
              onClick={() => toggle(index)}
              className={cn(
                "w-full flex items-start gap-3 text-left rounded-xl border px-4 py-3 transition-colors",
                "hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isDone ? "bg-muted/40 border-muted" : "bg-card border-border",
              )}
              aria-pressed={isDone}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold",
                  isDone
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-primary/50 text-primary",
                )}
                aria-hidden
              >
                {isDone ? <Check className="w-4 h-4" /> : index + 1}
              </span>
              <span
                className={cn(
                  "text-lg leading-relaxed flex-1",
                  isDone && "line-through text-muted-foreground",
                )}
              >
                {step}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
