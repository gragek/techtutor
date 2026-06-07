import { useRoute } from "wouter";
import { Loader2 } from "lucide-react";
import { useGetSharedConversation, type OpenaiMessage } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { AssistantContent } from "@/components/assistant-content";
import { ChatMarkdown } from "@/components/chat-markdown";
import { QueryErrorPanel, queryErrorMessage } from "@/components/query-error-panel";
import { useRouteMeta } from "@/hooks/use-route-meta";
import { cn } from "@/lib/utils";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function ShareView() {
  const [, params] = useRoute("/share/:token");
  const token = params?.token?.trim() ?? "";
  useRouteMeta("Shared conversation");

  const { data, isLoading, isError, error, refetch } = useGetSharedConversation(token);

  if (!token) {
    return (
      <div className="max-w-3xl mx-auto p-8 text-center space-y-4">
        <h1 className="text-2xl font-serif font-bold text-primary">Invalid link</h1>
        <p className="text-muted-foreground text-lg">This share address is not complete.</p>
        <Button asChild className="rounded-full">
          <Link href="/">Go home</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 space-y-6">
      <div className="space-y-2">
        <p className="text-sm font-medium text-primary">Read-only shared chat</p>
        {isLoading ? (
          <div className="flex items-center gap-2 text-muted-foreground" aria-busy="true">
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading…
          </div>
        ) : data?.title ? (
          <h1 className="text-3xl font-serif font-bold text-primary">{data.title}</h1>
        ) : (
          <h1 className="text-3xl font-serif font-bold text-primary">Shared conversation</h1>
        )}
        {data?.createdAt ? (
          <p className="text-muted-foreground">
            Started{" "}
            {new Date(data.createdAt).toLocaleDateString(undefined, {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        ) : null}
      </div>

      {isError ? (
        <QueryErrorPanel
          title="Could not open this link"
          message={queryErrorMessage(error)}
          onRetry={() => void refetch()}
        />
      ) : isLoading ? (
        <div className="space-y-4" aria-hidden>
          {[1, 2].map((i) => (
            <Card key={i} className="h-24 animate-pulse bg-muted" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {(data?.messages ?? []).map((msg: OpenaiMessage, i: number) => (
            <div
              key={msg.id ?? i}
              className={cn("flex w-full", msg.role === "user" ? "justify-end" : "justify-start")}
            >
              <Card
                className={cn(
                  "max-w-[90%]",
                  msg.role === "user" ? "bg-primary text-primary-foreground border-none" : "",
                )}
              >
                <CardContent className="p-4">
                  {msg.role === "user" ? (
                    <ChatMarkdown variant="user" className="text-lg">
                      {msg.content}
                    </ChatMarkdown>
                  ) : (
                    <AssistantContent
                      content={msg.content}
                      messageKey={`share-${String(msg.id ?? i)}`}
                      className="text-lg"
                    />
                  )}
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      )}

      <p className="text-center text-muted-foreground text-base pt-4">
        Want your own tutor?{" "}
        <Link href="/ask" className="text-primary font-medium underline">
          Ask for Help
        </Link>
      </p>
    </div>
  );
}
