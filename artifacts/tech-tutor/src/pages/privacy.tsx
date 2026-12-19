import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useRouteMeta } from "@/hooks/use-route-meta";

export default function Privacy() {
  useRouteMeta("Privacy");

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold text-primary font-serif">Privacy</h1>
        <p className="text-xl text-muted-foreground leading-relaxed">
          A plain-language summary of what TechTutor stores and where it lives.
        </p>
      </div>

      <Card>
        <CardContent className="p-6 md:p-8 space-y-6 text-lg leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Conversations</h2>
            <p className="text-muted-foreground">
              Questions and answers you send in <strong className="text-foreground">Ask</strong> are
              saved on the server so you can reopen them from History. They are tied to this browser
              session. When you sign in with email, chats are linked to your account.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Settings on your device</h2>
            <p className="text-muted-foreground">
              Preferences such as text size, theme, and optional device notes are stored in your
              browser&apos;s local storage. They are not uploaded unless you include them in a
              message and choose to share context with the tutor.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Optional API key</h2>
            <p className="text-muted-foreground">
              If you turn on developer mode and add your own API key, it stays in your browser only.
              It is sent with requests from your device when you use Ask; it is not shared with other
              users.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Drafts and step progress</h2>
            <p className="text-muted-foreground">
              Unsent message drafts, checklist progress on steps, and &ldquo;last viewed&rdquo; guide
              markers are kept locally on your device to help you continue later.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Cookies</h2>
            <p className="text-muted-foreground">
              We use essential cookies to keep you signed in and remember your session. Preference
              cookies may be stored locally in your browser. You can dismiss the cookie notice on
              first visit; we do not use third-party advertising cookies.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Subscriptions &amp; billing</h2>
            <p className="text-muted-foreground">
              Free accounts include daily limits on questions and read-aloud. TechTutor Plus
              subscriptions are processed by Stripe. Payment details are stored by Stripe, not on
              our servers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Export &amp; deletion</h2>
            <p className="text-muted-foreground">
              When signed in, you can download a copy of your account data or permanently delete
              your account from{" "}
              <Link href="/settings" className="text-primary underline font-medium">
                Settings
              </Link>
              . Deleting your account removes conversations, usage records, and subscription links
              tied to your email.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-primary">Your controls</h2>
            <p className="text-muted-foreground">
              Delete individual chats from History, or clear everything in{" "}
              <Link href="/settings" className="text-primary underline font-medium">
                Settings
              </Link>
              . Clearing history permanently removes server-stored conversations.
            </p>
          </section>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button variant="outline" className="rounded-xl" asChild>
          <Link href="/safety">Safety & how it works</Link>
        </Button>
        <Button variant="ghost" className="rounded-xl" asChild>
          <Link href="/settings">Settings</Link>
        </Button>
      </div>
    </div>
  );
}
