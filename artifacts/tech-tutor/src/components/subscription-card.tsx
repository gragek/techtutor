import { useCreateBillingCheckout, useCreateBillingPortal, useGetAuthMe, useGetBillingPlan } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Crown, ExternalLink, Loader2, Sparkles } from "lucide-react";

function UsageMeter(props: {
  label: string;
  used: number;
  limit: number;
}) {
  const pct = Math.min(100, Math.round((props.used / Math.max(props.limit, 1)) * 100));
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-base">
        <span>{props.label}</span>
        <span className="text-muted-foreground">
          {props.used} / {props.limit} today
        </span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function SubscriptionCard() {
  const { toast } = useToast();
  const { data: me, isLoading } = useGetAuthMe();
  const { data: pricing } = useGetBillingPlan();
  const checkout = useCreateBillingCheckout();
  const portal = useCreateBillingPortal();

  const startCheckout = async () => {
    if (!me?.user) {
      toast({
        title: "Sign in first",
        description: "Create an account with your email, then upgrade to Plus.",
      });
      return;
    }
    try {
      const res = await checkout.mutateAsync();
      window.location.href = res.url;
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Could not start checkout",
        description: e instanceof Error ? e.message : "Try again later.",
      });
    }
  };

  const openPortal = async () => {
    try {
      const res = await portal.mutateAsync();
      window.location.href = res.url;
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Could not open billing portal",
        description: e instanceof Error ? e.message : "Try again later.",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground py-2">
        <Loader2 className="w-5 h-5 animate-spin" aria-hidden />
        Loading plan…
      </div>
    );
  }

  if (me?.isPremium) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-primary">
          <Crown className="w-5 h-5" aria-hidden />
          <p className="text-lg font-medium">TechTutor Plus is active</p>
        </div>
        <p className="text-muted-foreground text-base leading-relaxed">
          Unlimited questions and read-aloud on this account.
        </p>
        {me.billingConfigured ? (
          <Button
            type="button"
            variant="outline"
            className="rounded-xl"
            disabled={portal.isPending}
            onClick={() => void openPortal()}
          >
            {portal.isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden />
            ) : (
              <>
                Manage subscription
                <ExternalLink className="w-4 h-4 ml-2" aria-hidden />
              </>
            )}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-primary" aria-hidden />
        <p className="text-lg font-medium">Free plan</p>
      </div>

      {me?.usage ? (
        <div className="space-y-4">
          <UsageMeter
            label="Questions"
            used={me.usage.aiMessagesUsed}
            limit={me.usage.aiMessagesLimit}
          />
          <UsageMeter
            label="Read aloud"
            used={me.usage.ttsUsed}
            limit={me.usage.ttsLimit}
          />
          <p className="text-sm text-muted-foreground">
            Limits reset daily at midnight UTC.
          </p>
        </div>
      ) : null}

      <div className="rounded-xl border bg-accent/40 p-4 space-y-3">
        <p className="font-medium text-lg">{pricing?.name ?? "TechTutor Plus"}</p>
        {pricing?.formatted ? (
          <p className="text-base text-muted-foreground">{pricing.formatted}</p>
        ) : null}
        <ul className="text-base text-muted-foreground space-y-1 list-disc pl-5">
          <li>Unlimited questions</li>
          <li>Unlimited read-aloud</li>
          <li>Sync history across devices when signed in</li>
        </ul>
        {!me?.user ? (
          <p className="text-sm text-muted-foreground">
            Sign in with your email below, then upgrade.
          </p>
        ) : null}
        <Button
          type="button"
          className="w-full rounded-xl text-lg"
          disabled={!me?.billingConfigured || checkout.isPending}
          onClick={() => void startCheckout()}
        >
          {checkout.isPending ? (
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden />
          ) : me?.billingConfigured ? (
            "Upgrade to Plus"
          ) : (
            "Upgrade coming soon"
          )}
        </Button>
      </div>
    </div>
  );
}
