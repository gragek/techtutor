import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { BookOpen, MessageCircle, Search } from "lucide-react";
import { useListFaqTopics, useListOpenaiConversations } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { recordSearch } from "@/lib/record-search";

export function GlobalSearch() {
  const [, setLocation] = useLocation();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const lastReported = useRef("");
  const { data: topics } = useListFaqTopics();
  const { data: conversations } = useListOpenaiConversations();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !isTypingTarget(e.target))) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const topicItems = useMemo(() => topics ?? [], [topics]);
  const convItems = useMemo(() => conversations ?? [], [conversations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return { topics: topicItems, conversations: convItems };
    const topicsFiltered = topicItems.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q),
    );
    const convFiltered = convItems.filter((c) => c.title.toLowerCase().includes(q));
    return { topics: topicsFiltered, conversations: convFiltered };
  }, [search, topicItems, convItems]);

  const total = filtered.topics.length + filtered.conversations.length;

  useEffect(() => {
    if (!open) return;
    const q = search.trim();
    if (q.length < 2) return;
    const key = `${q}:${total}`;
    if (lastReported.current === key) return;
    lastReported.current = key;
    const t = window.setTimeout(() => recordSearch(q, total, "global"), 400);
    return () => window.clearTimeout(t);
  }, [open, search, total]);

  const go = (href: string) => {
    setOpen(false);
    setSearch("");
    setLocation(href);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="hidden md:flex items-center gap-2 text-muted-foreground rounded-xl px-3 py-2 h-auto text-sm"
        onClick={() => setOpen(true)}
        aria-label="Search topics and conversations"
      >
        <Search className="w-4 h-4" aria-hidden />
        <span>Search…</span>
        <kbd className="pointer-events-none ml-2 hidden lg:inline-flex h-6 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-xs">
          /
        </kbd>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="md:hidden"
        onClick={() => setOpen(true)}
        aria-label="Search"
      >
        <Search className="w-6 h-6" />
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setSearch("");
        }}
      >
        <CommandInput
          placeholder="Search guides and past chats…"
          className="text-lg"
          value={search}
          onValueChange={setSearch}
        />
        <CommandList>
          <CommandEmpty>No matches. Try different words.</CommandEmpty>
          {filtered.topics.length > 0 ? (
            <CommandGroup heading="Topics">
              {filtered.topics.map((t) => (
                <CommandItem
                  key={`faq-${t.id}`}
                  value={`${t.title} ${t.category} ${t.description}`}
                  onSelect={() => go(`/faq/${t.id}`)}
                  className="text-base py-3"
                >
                  <BookOpen className="mr-2 h-5 w-5 shrink-0 text-primary" />
                  <span className="truncate">{t.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
          {filtered.conversations.length > 0 ? (
            <>
              <CommandSeparator />
              <CommandGroup heading="Conversations">
                {filtered.conversations.map((c) => (
                  <CommandItem
                    key={`conv-${c.id}`}
                    value={`${c.title} chat`}
                    onSelect={() => go(`/ask/${c.id}`)}
                    className="text-base py-3"
                  >
                    <MessageCircle className="mr-2 h-5 w-5 shrink-0 text-primary" />
                    <span className="truncate">{c.title}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          ) : null}
        </CommandList>
      </CommandDialog>
    </>
  );
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}
