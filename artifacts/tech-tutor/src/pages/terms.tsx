import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useRouteMeta } from "@/hooks/use-route-meta";

export default function Terms() {
  useRouteMeta("Terms of use");

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold text-primary font-serif">Terms of use</h1>
        <p className="text-xl text-muted-foreground leading-relaxed">
          Plain-language terms for using TechTutor. This is not legal advice; your organization may
          provide its own policy.
        </p>
      </div>

      <Card>
        <CardContent className="p-6 md:p-8 space-y-6 text-lg leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Educational purpose</h2>
            <p className="text-muted-foreground">
              TechTutor offers step-by-step technology guidance. It does not replace professional IT
              support, medical advice, financial advice, or emergency services.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Your responsibility</h2>
            <p className="text-muted-foreground">
              You are responsible for actions you take on your devices. Do not share passwords, one-time
              codes, or banking details in chat. If someone pressures you to act quickly, pause and see{" "}
              <Link href="/safety" className="text-primary underline font-medium">
                Safety
              </Link>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">AI limitations</h2>
            <p className="text-muted-foreground">
              Answers are generated automatically and may be incomplete or outdated. Verify important
              steps with official help sites listed under{" "}
              <Link href="/help/local" className="text-primary underline font-medium">
                Local help
              </Link>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Shared links</h2>
            <p className="text-muted-foreground">
              If you create a read-only share link for a conversation, anyone with the link can read that
              chat until it expires. Only share with people you trust.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Subscriptions</h2>
            <p className="text-muted-foreground">
              TechTutor Plus removes daily question and read-aloud limits. Subscriptions renew
              automatically until cancelled in the billing portal. Refunds follow Stripe and your
              local consumer rules.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Account deletion</h2>
            <p className="text-muted-foreground">
              You may delete your account at any time from Settings. Deletion is permanent and
              removes saved conversations on our servers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Availability</h2>
            <p className="text-muted-foreground">
              We may update, limit, or discontinue features. Offline mode may show cached guides but cannot
              send new questions without a connection.
            </p>
          </section>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button variant="outline" className="rounded-xl" asChild>
          <Link href="/privacy">Privacy</Link>
        </Button>
        <Button variant="ghost" className="rounded-xl" asChild>
          <Link href="/">Home</Link>
        </Button>
      </div>
    </div>
  );
}
