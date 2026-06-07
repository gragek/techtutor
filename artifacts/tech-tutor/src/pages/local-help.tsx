import { ExternalLink } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LOCAL_HELP_RESOURCES } from "@/lib/local-help";
import { useRouteMeta } from "@/hooks/use-route-meta";

export default function LocalHelp() {
  useRouteMeta("Local help & escalation");

  const byCategory = LOCAL_HELP_RESOURCES.reduce<Record<string, typeof LOCAL_HELP_RESOURCES>>(
    (acc, r) => {
      if (!acc[r.category]) acc[r.category] = [];
      acc[r.category].push(r);
      return acc;
    },
    {},
  );

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold text-primary font-serif">
          Local help &amp; escalation
        </h1>
        <p className="text-xl text-muted-foreground leading-relaxed">
          TechTutor is for learning at your own pace. When you need official support, in-person help,
          or to report a scam, these trusted resources can help.
        </p>
      </div>

      {Object.entries(byCategory).map(([category, items]) => (
        <section key={category} className="space-y-3" aria-labelledby={`cat-${category}`}>
          <h2 id={`cat-${category}`} className="text-2xl font-serif font-bold text-primary">
            {category}
          </h2>
          <ul className="space-y-3">
            {items.map((r) => (
              <li key={r.url}>
                <Card>
                  <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="flex-1 min-w-0 space-y-1">
                      <h3 className="text-xl font-semibold">{r.title}</h3>
                      <p className="text-muted-foreground text-lg leading-relaxed">{r.description}</p>
                    </div>
                    <Button variant="outline" className="rounded-xl shrink-0" asChild>
                      <a href={r.url} target="_blank" rel="noopener noreferrer">
                        Open site
                        <ExternalLink className="w-4 h-4 ml-2" aria-hidden />
                      </a>
                    </Button>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="flex flex-wrap gap-3 pt-4">
        <Button variant="outline" className="rounded-xl" asChild>
          <Link href="/safety">Safety &amp; scams</Link>
        </Button>
        <Button variant="ghost" className="rounded-xl" asChild>
          <Link href="/ask">Ask TechTutor</Link>
        </Button>
      </div>
    </div>
  );
}
