import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { HelpCircle, ArrowRight, MessageCircle, BookOpen } from "lucide-react";
import { readLastFaqView } from "@/lib/local-persistence";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useListFaqTopics, useListOpenaiConversations } from "@workspace/api-client-react";
import { HomeSearch } from "@/components/home-search";
import { QueryErrorPanel, queryErrorMessage } from "@/components/query-error-panel";
import { isPopularTopicTitle } from "@/lib/popular-topics";
import { useSettingsStore } from "@/lib/settings-store";

export default function Home() {
  const [, setLocation] = useLocation();
  const { hasVisitedHomeBefore, setHasVisitedHomeBefore } = useSettingsStore();
  const [isReturningUser] = useState(() => hasVisitedHomeBefore);

  useEffect(() => {
    if (!hasVisitedHomeBefore) {
      setHasVisitedHomeBefore(true);
    }
  }, [hasVisitedHomeBefore, setHasVisitedHomeBefore]);

  const {
    data: topics,
    isLoading: topicsLoading,
    isError: topicsError,
    error: topicsErr,
    refetch: refetchTopics,
  } = useListFaqTopics();
  const {
    data: conversations,
    isLoading: convLoading,
    isError: convError,
    error: convErr,
    refetch: refetchConversations,
  } = useListOpenaiConversations();

  const [lastFaq] = useState(() => readLastFaqView());
  const latestConversation = conversations?.[0];
  const recentConversations = conversations?.slice(0, 2) ?? [];
  const topTopics = topics?.slice(0, 4) ?? [];
  const startHereTopics =
    topics?.filter((t) => isPopularTopicTitle(t.title)).slice(0, 6) ?? [];
  const showContinue =
    Boolean(latestConversation) || Boolean(lastFaq);

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl md:text-5xl font-bold text-primary">
          {isReturningUser ? "Welcome back" : "Welcome to TechTutor"}
        </h1>
        <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl leading-relaxed">
          {isReturningUser
            ? "Ask a new question or jump into a recent chat. I will keep the steps clear and calm."
            : "I am your patient technology companion. I help you understand your devices, step by step, at your own pace."}
        </p>
      </div>

      <Card className="bg-primary text-primary-foreground border-none overflow-hidden relative">
        <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none">
          <HelpCircle className="w-64 h-64 -mb-16 -mr-16" aria-hidden />
        </div>
        <CardContent className="p-6 md:p-10 flex flex-col sm:flex-row items-center justify-between gap-6 relative z-10">
          <div className="space-y-3">
            <h2 className="text-2xl md:text-3xl font-bold">
              {isReturningUser ? "What do you want to figure out?" : "Have a question?"}
            </h2>
            <p className="text-primary-foreground/80 text-lg">
              Ask anything about your phone, computer, or the internet. There are no silly questions.
            </p>
          </div>
          <Button
            size="lg"
            variant="secondary"
            className="w-full sm:w-auto text-xl py-8 px-8 rounded-full shadow-lg hover-elevate-2 transition-transform"
            onClick={() => setLocation("/ask")}
          >
            <HelpCircle className="w-6 h-6 mr-2" aria-hidden />
            Ask for Help
          </Button>
        </CardContent>
      </Card>

      <HomeSearch />

      {startHereTopics.length > 0 && !topicsLoading ? (
        <section className="space-y-4" aria-labelledby="start-here-heading">
          <h2 id="start-here-heading" className="text-2xl font-serif font-bold text-primary">
            Start here
          </h2>
          <p className="text-muted-foreground text-lg">
            Popular guides many people open first.
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            {startHereTopics.map((topic) => (
              <Link key={topic.id} href={`/faq/${topic.id}`}>
                <Card className="h-full hover:border-primary/50 transition-colors cursor-pointer hover-elevate">
                  <CardContent className="p-5">
                    <h3 className="text-lg font-bold text-primary">{topic.title}</h3>
                    <p className="text-muted-foreground line-clamp-2 mt-1">{topic.description}</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {showContinue && !convLoading && (
        <section className="space-y-4" aria-labelledby="continue-heading">
          <h2 id="continue-heading" className="text-2xl font-serif font-bold text-primary">
            Continue where you left off
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {latestConversation ? (
              <Link href={`/ask/${latestConversation.id}`}>
                <Card className="h-full hover:border-primary/50 transition-colors cursor-pointer hover-elevate border-primary/30">
                  <CardContent className="p-5 flex items-start gap-4">
                    <div className="bg-primary/10 p-3 rounded-full text-primary shrink-0">
                      <MessageCircle className="w-7 h-7" aria-hidden />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-primary">Last conversation</p>
                      <p className="text-lg font-semibold truncate">{latestConversation.title}</p>
                      <p className="text-muted-foreground text-sm mt-1">Resume your chat</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ) : null}
            {lastFaq ? (
              <Link href={`/faq/${lastFaq.id}`}>
                <Card className="h-full hover:border-primary/50 transition-colors cursor-pointer hover-elevate border-primary/30">
                  <CardContent className="p-5 flex items-start gap-4">
                    <div className="bg-primary/10 p-3 rounded-full text-primary shrink-0">
                      <BookOpen className="w-7 h-7" aria-hidden />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-primary">Last guide</p>
                      <p className="text-lg font-semibold line-clamp-2">{lastFaq.title}</p>
                      <p className="text-muted-foreground text-sm mt-1">Open the step-by-step guide</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ) : null}
          </div>
        </section>
      )}

      <section className="space-y-4" aria-labelledby="recent-heading">
        <div className="flex items-center justify-between gap-2">
          <h2 id="recent-heading" className="text-2xl font-serif font-bold text-primary">
            Recent Questions
          </h2>
          {(conversations?.length ?? 0) > 0 ? (
            <Button variant="ghost" onClick={() => setLocation("/history")} className="text-lg shrink-0">
              View All <ArrowRight className="w-5 h-5 ml-2" aria-hidden />
            </Button>
          ) : null}
        </div>

        {convError ? (
          <QueryErrorPanel
            title="Could not load recent chats"
            message={queryErrorMessage(convErr)}
            onRetry={() => void refetchConversations()}
          />
        ) : convLoading ? (
          <div className="grid gap-3" aria-busy="true" aria-label="Loading recent conversations">
            {[1, 2].map((i) => (
              <Card key={i} className="animate-pulse bg-muted/80 h-[88px]" />
            ))}
          </div>
        ) : recentConversations.length > 0 ? (
          <div className="grid gap-3">
            {recentConversations.map((conv) => (
              <Link key={conv.id} href={`/ask/${conv.id}`}>
                <Card className="hover:border-primary/50 transition-colors cursor-pointer hover-elevate">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="bg-muted p-3 rounded-full text-primary" aria-hidden>
                      <MessageCircle className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-lg font-medium truncate">{conv.title}</p>
                      <p className="text-muted-foreground text-sm">
                        {new Date(conv.createdAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <ArrowRight className="w-6 h-6 text-muted-foreground shrink-0" aria-hidden />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <Card className="border-dashed bg-muted/30">
            <CardContent className="p-6 text-muted-foreground text-lg leading-relaxed">
              When you ask questions, your two most recent chats will show up here for quick access.
            </CardContent>
          </Card>
        )}
      </section>

      <section className="space-y-4" aria-labelledby="topics-heading">
        <div className="flex items-center justify-between gap-2">
          <h2 id="topics-heading" className="text-2xl font-serif font-bold text-primary">
            Common Topics
          </h2>
          <Button variant="ghost" onClick={() => setLocation("/faq")} className="text-lg shrink-0">
            View All <ArrowRight className="w-5 h-5 ml-2" aria-hidden />
          </Button>
        </div>

        {topicsError ? (
          <QueryErrorPanel
            title="Could not load topics"
            message={queryErrorMessage(topicsErr)}
            onRetry={() => void refetchTopics()}
          />
        ) : topicsLoading ? (
          <div className="grid sm:grid-cols-2 gap-4" aria-busy="true" aria-label="Loading topics">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="h-32 animate-pulse bg-muted" />
            ))}
          </div>
        ) : topTopics.length === 0 ? (
          <Card className="border-dashed bg-muted/30">
            <CardContent className="p-6 text-muted-foreground text-lg leading-relaxed">
              Step-by-step guides will appear here when they are available. You can still use{" "}
              <span className="font-medium text-foreground">Ask for Help</span> above for anything
              else.
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {topTopics.map((topic) => (
              <Link key={topic.id} href={`/faq/${topic.id}`}>
                <Card className="h-full hover:border-primary/50 transition-colors cursor-pointer hover-elevate group">
                  <CardContent className="p-6 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xl font-bold group-hover:text-primary transition-colors">
                        {topic.title}
                      </h3>
                      <ArrowRight
                        className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors shrink-0"
                        aria-hidden
                      />
                    </div>
                    <p className="text-muted-foreground line-clamp-2 text-lg">{topic.description}</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
