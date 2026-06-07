import { useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  useListOpenaiConversations,
  useDeleteOpenaiConversation,
  useUpdateOpenaiConversation,
  getListOpenaiConversationsQueryKey,
} from "@workspace/api-client-react";
import type { OpenaiConversation } from "@workspace/api-client-react";
import { MessageCircle, ArrowRight, Clock, Trash2, Loader2, Search, ArrowUpDown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { QueryErrorPanel, queryErrorMessage } from "@/components/query-error-panel";
import { ConversationTitleEditor } from "@/components/conversation-title-editor";

type SortOrder = "newest" | "oldest";

const ROW_ESTIMATE_PX = 136;

function HistoryConversationRow({
  conv,
  onDelete,
  onRename,
}: {
  conv: OpenaiConversation;
  onDelete: (id: number, e: React.MouseEvent) => void | Promise<void>;
  onRename: (id: number, title: string) => Promise<void>;
}) {
  return (
    <Link href={`/ask/${conv.id}`} className="block">
      <Card className="hover:border-primary/50 transition-colors cursor-pointer group relative">
        <CardContent className="p-6 flex items-center gap-6">
          <div className="hidden sm:flex bg-primary/10 p-4 rounded-full text-primary shrink-0">
            <MessageCircle className="w-8 h-8" aria-hidden />
          </div>

          <div
            className="flex-1 min-w-0 pr-12 sm:pr-14"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <ConversationTitleEditor
              title={conv.title}
              onSave={(title) => onRename(conv.id, title)}
              className="text-xl font-bold text-foreground mb-1"
              inputClassName="text-xl font-bold"
            />
            <p className="text-muted-foreground text-lg flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0" aria-hidden />
              {new Date(conv.createdAt).toLocaleDateString(undefined, {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>

          <div className="absolute right-3 sm:right-4 flex items-center gap-1 sm:gap-2">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10 z-10"
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`Delete conversation: ${conv.title}`}
                >
                  <Trash2 className="w-5 h-5" aria-hidden />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
                  <AlertDialogDescription className="text-lg">
                    This will permanently remove this conversation from your history. This action cannot
                    be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="text-lg">Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90 text-lg"
                    onClick={(e) => void onDelete(conv.id, e)}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <div className="text-muted-foreground group-hover:text-primary transition-colors p-2" aria-hidden>
              <ArrowRight className="w-6 h-6" />
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function History() {
  const {
    data: conversations,
    isLoading,
    isError,
    error,
    refetch,
  } = useListOpenaiConversations();
  const deleteMutation = useDeleteOpenaiConversation();
  const updateMutation = useUpdateOpenaiConversation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const listScrollRef = useRef<HTMLDivElement>(null);

  const filteredSorted = useMemo(() => {
    if (!conversations?.length) return [];
    const q = search.trim().toLowerCase();
    const list = q
      ? conversations.filter((c) => c.title.toLowerCase().includes(q))
      : [...conversations];
    list.sort((a, b) => {
      const ta = new Date(a.createdAt).getTime();
      const tb = new Date(b.createdAt).getTime();
      return sortOrder === "newest" ? tb - ta : ta - tb;
    });
    return list;
  }, [conversations, search, sortOrder]);

  const virtualizer = useVirtualizer({
    count: filteredSorted.length,
    getScrollElement: () => listScrollRef.current,
    estimateSize: () => ROW_ESTIMATE_PX,
    overscan: 8,
  });

  const handleRename = async (id: number, title: string) => {
    try {
      await updateMutation.mutateAsync({ id, data: { title } });
      await queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
      toast({ title: "Title updated", description: "Your conversation name has been saved." });
    } catch {
      toast({
        title: "Could not rename",
        description: "Something went wrong while saving the title. Try again.",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      await deleteMutation.mutateAsync({ id });
      await queryClient.invalidateQueries({
        predicate: (q) => {
          const k = q.queryKey[0];
          return typeof k === "string" && k.startsWith("/api/openai/conversations");
        },
      });
      toast({
        title: "Conversation deleted",
        description: "The conversation has been removed from your history.",
      });
    } catch {
      toast({
        title: "Could not delete",
        description: "Something went wrong while removing this chat. Try again in a moment.",
        variant: "destructive",
      });
    }
  };

  const hasConversations = (conversations?.length ?? 0) > 0;

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold text-primary font-serif">
          Conversation History
        </h1>
        <p className="text-xl text-muted-foreground">
          Review past questions you have asked and the guidance you received.
        </p>
      </div>

      {isError ? (
        <QueryErrorPanel
          title="Could not load history"
          message={queryErrorMessage(error)}
          onRetry={() => void refetch()}
        />
      ) : isLoading ? (
        <div className="flex justify-center py-12" aria-busy="true" aria-label="Loading history">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : !hasConversations ? (
        <Card className="bg-muted/50 border-dashed border-2">
          <CardContent className="p-12 text-center space-y-4">
            <Clock className="w-16 h-16 text-muted-foreground mx-auto opacity-50" aria-hidden />
            <h2 className="text-2xl font-serif font-bold text-muted-foreground">No history yet</h2>
            <p className="text-lg text-muted-foreground">
              When you ask questions, they will appear here so you can easily review them later.
            </p>
            <div className="pt-4">
              <Button size="lg" className="rounded-full text-lg" asChild>
                <Link href="/ask">Ask a Question</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-4 sm:items-end sm:justify-between">
            <div className="space-y-2 flex-1 max-w-md">
              <Label htmlFor="history-search" className="text-base font-medium">
                Search by title
              </Label>
              <div className="relative">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none"
                  aria-hidden
                />
                <Input
                  id="history-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="e.g. Wi-Fi, printer, email"
                  className="pl-10 text-lg rounded-xl"
                  autoComplete="off"
                />
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-sm text-muted-foreground hidden sm:inline" id="sort-label">
                Order
              </span>
              <div
                className="flex rounded-lg border bg-muted/40 p-1"
                role="group"
                aria-labelledby="sort-label"
              >
                <Button
                  type="button"
                  variant={sortOrder === "newest" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-md gap-1.5"
                  onClick={() => setSortOrder("newest")}
                  aria-pressed={sortOrder === "newest"}
                >
                  <ArrowUpDown className="w-4 h-4" aria-hidden />
                  Newest
                </Button>
                <Button
                  type="button"
                  variant={sortOrder === "oldest" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-md gap-1.5"
                  onClick={() => setSortOrder("oldest")}
                  aria-pressed={sortOrder === "oldest"}
                >
                  <ArrowUpDown className="w-4 h-4 rotate-180" aria-hidden />
                  Oldest
                </Button>
              </div>
            </div>
          </div>

          {filteredSorted.length === 0 ? (
            <Card className="border-dashed bg-muted/30">
              <CardContent className="p-8 text-center space-y-3">
                <p className="text-lg text-muted-foreground">
                  No conversations match{" "}
                  <span className="font-medium text-foreground">&ldquo;{search.trim()}&rdquo;</span>.
                </p>
                <Button type="button" variant="outline" onClick={() => setSearch("")}>
                  Clear search
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div
              ref={listScrollRef}
              className="max-h-[min(70dvh,560px)] overflow-auto rounded-xl border border-border/60 bg-muted/20"
              role="list"
              aria-label="Conversations"
            >
              <div
                className="relative w-full"
                style={{ height: virtualizer.getTotalSize() }}
              >
                {virtualizer.getVirtualItems().map((vi) => {
                  const conv = filteredSorted[vi.index];
                  return (
                    <div
                      key={conv.id}
                      role="listitem"
                      className="absolute left-0 top-0 w-full px-1 pb-4 box-border"
                      style={{ transform: `translateY(${vi.start}px)` }}
                    >
                      <HistoryConversationRow
                        conv={conv}
                        onDelete={handleDelete}
                        onRename={handleRename}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
