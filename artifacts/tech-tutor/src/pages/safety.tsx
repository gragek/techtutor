import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useRouteMeta } from "@/hooks/use-route-meta";

export default function Safety() {
  useRouteMeta("Safety & How It Works");

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold text-primary font-serif">
          Safety &amp; how it works
        </h1>
        <p className="text-xl text-muted-foreground leading-relaxed">
          What TechTutor can do, what it cannot do, and how to stay safe online.
        </p>
      </div>

      <Card>
        <CardContent className="p-6 md:p-8 space-y-6 text-lg leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">How TechTutor helps</h2>
            <p className="text-muted-foreground">
              TechTutor explains everyday technology in calm, step-by-step language. It can search
              built-in guides, read text you type, and look at photos or PDFs you choose to attach.
              It is meant for learning — not for emergencies or account recovery on your behalf.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Limits to know</h2>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
              <li>Answers may be wrong or out of date for your exact device or software version.</li>
              <li>It cannot log into accounts, move money, or fix billing for you.</li>
              <li>
                If you are locked out, lost money, or think you were scammed, contact your bank,
                carrier, or a trusted person — not only this app.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">TechTutor will never ask you to</h2>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
              <li>Share passwords, PINs, or one-time codes</li>
              <li>Buy gift cards to pay a fine or fix a “virus”</li>
              <li>Install remote-access software for a stranger who called you</li>
              <li>Rush because your account will be “closed in an hour”</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Common scam signs</h2>
            <p className="text-muted-foreground">
              Unexpected calls claiming to be Microsoft, Apple, Amazon, the IRS, or your bank;
              pop-ups that lock your screen; emails asking you to “verify” by clicking a link; anyone
              who says not to tell family. Pause, hang up, and verify using a phone number you look up
              yourself.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Manage your data</h2>
            <p className="text-muted-foreground">
              See{" "}
              <Link href="/privacy" className="text-primary underline font-medium">
                Privacy
              </Link>{" "}
              for what is stored. Delete chats in History or clear all conversations in{" "}
              <Link href="/settings" className="text-primary underline font-medium">
                Settings
              </Link>
              .
            </p>
          </section>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button className="rounded-xl" asChild>
          <Link href="/ask">Ask for help</Link>
        </Button>
        <Button variant="outline" className="rounded-xl" asChild>
          <Link href="/privacy">Privacy</Link>
        </Button>
      </div>
    </div>
  );
}
