import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { friendlyHttpErrorMessage } from "@/lib/http-error-messages";

export type QueryErrorPanelProps = {
  /** Short heading shown next to the icon */
  title?: string;
  /** Human-readable explanation or error.message */
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
};

/**
 * Consistent inline error UI for failed TanStack Query requests.
 */
export function QueryErrorPanel({
  title = "Something went wrong",
  message,
  onRetry,
  retryLabel = "Try again",
  className,
}: QueryErrorPanelProps) {
  return (
    <Card
      className={cn(
        "border-destructive/40 bg-destructive/5 text-destructive-foreground",
        className,
      )}
      role="alert"
    >
      <CardContent className="p-4 md:p-6 flex flex-col sm:flex-row sm:items-start gap-4">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <AlertCircle
            className="w-6 h-6 shrink-0 text-destructive mt-0.5"
            aria-hidden
          />
          <div className="space-y-1 min-w-0">
            <p className="font-semibold text-foreground text-lg">{title}</p>
            <p className="text-muted-foreground text-base leading-relaxed break-words">
              {message}
            </p>
          </div>
        </div>
        {onRetry ? (
          <Button
            type="button"
            variant="outline"
            className="shrink-0 self-start border-destructive/50 hover:bg-destructive/10"
            onClick={() => onRetry()}
          >
            {retryLabel}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function queryErrorMessage(err: unknown): string {
  return friendlyHttpErrorMessage(
    err,
    "We could not load this content. Check your connection and try again.",
  );
}
