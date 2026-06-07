import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { Search } from "lucide-react";
import { useListFaqTopics, useListOpenaiConversations } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { recordSearch } from "@/lib/record-search";

export function HomeSearch() {
  const [, setLocation] = useLocation();
  const [query, setQuery] = useState("");
  const { data: topics } = useListFaqTopics();
  const { data: conversations } = useListOpenaiConversations();
  const lastReported = useRef("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return { topics: [], conversations: [] };
    const topicHits =
      topics?.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q),
      ) ?? [];
    const convHits =
      conversations?.filter((c) => c.title.toLowerCase().includes(q)) ?? [];
    return { topics: topicHits.slice(0, 5), conversations: convHits.slice(0, 5) };
  }, [query, topics, conversations]);

  const total = results.topics.length + results.conversations.length;

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const key = `${q}:${total}`;
    if (lastReported.current === key) return;
    lastReported.current = key;
    const t = window.setTimeout(() => recordSearch(q, total, "home"), 400);
    return () => window.clearTimeout(t);
  }, [query, total]);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none"
          aria-hidden
        />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search guides and chats…"
          className="pl-11 text-lg rounded-xl"
          aria-label="Search from home"
        />
      </div>
      {query.trim().length >= 2 ? (
        <Card className="border-primary/20">
          <CardContent className="p-4 space-y-4">
            {total === 0 ? (
              <p className="text-muted-foreground text-lg">
                No matches. Try Ask for Help with your question.
              </p>
            ) : null}
            {results.topics.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-medium text-primary">Topics</p>
                <ul className="space-y-1">
                  {results.topics.map((t) => (
                    <li key={t.id}>
                      <button
                        type="button"
                        className="text-left w-full text-lg hover:text-primary underline-offset-2 hover:underline"
                        onClick={() => setLocation(`/faq/${t.id}`)}
                      >
                        {t.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {results.conversations.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-medium text-primary">Chats</p>
                <ul className="space-y-1">
                  {results.conversations.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        className="text-left w-full text-lg hover:text-primary underline-offset-2 hover:underline truncate"
                        onClick={() => setLocation(`/ask/${c.id}`)}
                      >
                        {c.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
