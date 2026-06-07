import { useEffect } from "react";
import { useRoute, Link, useLocation } from "wouter";
import { useGetFaqTopic, ApiError, getGetFaqTopicQueryKey } from "@workspace/api-client-react";
import { ArrowLeft, BookOpen, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryErrorPanel, queryErrorMessage } from "@/components/query-error-panel";
import { saveLastFaqView, writeAskSeed } from "@/lib/local-persistence";

function buildAskMessageFromTopic(topic: {
  title: string;
  description: string;
  steps?: string[] | null;
}): string {
  const stepHint =
    topic.steps && topic.steps.length > 0
      ? ` I have read the steps starting with: "${topic.steps[0]}".`
      : "";
  return `I am following the guide "${topic.title}". ${topic.description}${stepHint} I need help because `;
}

export default function FaqDetail() {
  const [, setLocation] = useLocation();
  const [, params] = useRoute("/faq/:id");
  const rawId = params?.id ?? "";
  const id = parseInt(rawId, 10);
  const idValid = Boolean(rawId) && Number.isFinite(id) && id > 0;

  const {
    data: topic,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetFaqTopic(id, {
    query: {
      enabled: idValid,
      queryKey: getGetFaqTopicQueryKey(id),
    },
  });

  useEffect(() => {
    if (!topic) return;
    saveLastFaqView({ id: topic.id, title: topic.title, category: topic.category });
  }, [topic?.id, topic?.title, topic?.category]);

  if (!idValid) {
    return (
      <div className="max-w-3xl mx-auto p-4 md:p-8 text-center space-y-4">
        <h1 className="text-2xl font-bold">Invalid topic link</h1>
        <p className="text-muted-foreground text-lg">
          This address does not point to a real guide. Choose a topic from the list.
        </p>
        <Button asChild variant="outline">
          <Link href="/faq">Return to Topics</Link>
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto p-4 md:p-8 space-y-8" aria-busy="true" aria-label="Loading guide">
        <Skeleton className="h-10 w-24" />
        <div className="space-y-4">
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-5/6" />
        </div>
        <div className="space-y-4 pt-8">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (isError) {
    const isNotFound = error instanceof ApiError && error.status === 404;
    if (isNotFound) {
      return (
        <div className="max-w-3xl mx-auto p-4 md:p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold">Topic not found</h1>
          <p className="text-muted-foreground text-lg max-w-md mx-auto">
            We could not find this guide. It may have been removed, or the link may be out of date.
          </p>
          <Button asChild variant="outline">
            <Link href="/faq">Return to Topics</Link>
          </Button>
        </div>
      );
    }
    return (
      <div className="max-w-3xl mx-auto p-4 md:p-8 space-y-6">
        <QueryErrorPanel
          title="Could not load this guide"
          message={queryErrorMessage(error)}
          onRetry={() => void refetch()}
        />
        <div className="text-center">
          <Button asChild variant="ghost">
            <Link href="/faq">Back to Topics</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!topic) {
    return (
      <div className="max-w-3xl mx-auto p-4 md:p-8 text-center space-y-4">
        <h1 className="text-2xl font-bold">Topic not found</h1>
        <p className="text-muted-foreground text-lg">We could not find the guide you were looking for.</p>
        <Button asChild variant="outline">
          <Link href="/faq">Return to Topics</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 space-y-8">
      <div>
        <Button variant="ghost" className="mb-6 pl-0 hover:bg-transparent text-muted-foreground hover:text-foreground text-lg" asChild>
          <Link href="/faq">
            <ArrowLeft className="w-5 h-5 mr-2" aria-hidden />
            Back to Topics
          </Link>
        </Button>

        <div className="space-y-4">
          <div className="inline-flex items-center rounded-full border px-3 py-1 text-sm font-semibold text-primary bg-primary/5">
            {topic.category}
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-primary font-serif">{topic.title}</h1>
          <p className="text-xl text-muted-foreground leading-relaxed">{topic.description}</p>
        </div>
      </div>

      <div className="space-y-6 pt-4">
        <h2 className="text-2xl font-bold font-serif flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-primary" aria-hidden />
          Step-by-step Guide
        </h2>

        <div className="space-y-4">
          {topic.steps?.map((step, index) => (
            <Card key={index} className="border-none shadow-sm bg-card hover:shadow-md transition-shadow">
              <CardContent className="p-6 flex gap-4">
                <div className="shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary font-bold text-xl font-serif">
                  {index + 1}
                </div>
                <div className="pt-1.5 text-lg leading-relaxed">{step}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Card className="bg-primary/5 border-primary/20 mt-12">
        <CardContent className="p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-primary mx-auto" aria-hidden />
          <h3 className="text-2xl font-bold font-serif text-primary">Still need help?</h3>
          <p className="text-lg text-muted-foreground mb-4">
            If these steps did not quite work for you, I am happy to help you personally.
          </p>
          <Button
            size="lg"
            className="text-lg px-8 rounded-full"
            onClick={() => {
              writeAskSeed({
                message: buildAskMessageFromTopic(topic),
                topicId: topic.id,
                topicTitle: topic.title,
              });
              setLocation("/ask");
            }}
          >
            Ask about this guide
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
