import { Link } from "wouter";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Crown } from "lucide-react";

export function UsagePaywallDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  message?: string;
}) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="rounded-2xl max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl font-serif">
            <Crown className="w-6 h-6 text-primary" aria-hidden />
            Daily limit reached
          </DialogTitle>
          <DialogDescription className="text-base leading-relaxed pt-2">
            {props.message ??
              "You've used today's free questions. Upgrade to TechTutor Plus for unlimited help, or come back after midnight UTC."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col sm:flex-col gap-2">
          <Button asChild className="w-full rounded-xl text-lg">
            <Link href="/settings">View plans & upgrade</Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full rounded-xl"
            onClick={() => props.onOpenChange(false)}
          >
            Not now
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function isUsageLimitResponse(status: number, body: unknown): body is {
  error?: string;
  code?: string;
  limitType?: string;
} {
  return status === 402 && typeof body === "object" && body !== null;
}
