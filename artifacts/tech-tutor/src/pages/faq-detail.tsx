import { useRoute, Link } from "wouter";
import { useGetFaqTopic } from "@workspace/api-client-react";
import { ArrowLeft, BookOpen, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function FaqDetail() {
  const [, params] = useRoute("/faq/:id");
  const id = params?.id ? parseInt(params.id) : 0;

  const { data: topic, isLoading } = useGetFaqTopic(id, {
    query: { enabled: !!id }
  });

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto p-4 md:p-8 space-y-8">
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

  if (!topic) {
    return (
      <div className="max-w-3xl mx-auto p-4 md:p-8 text-center space-y-4">
        <h1 className="text-2xl font-bold">Topic not found</h1>
        <p className="text-muted-foreground">We couldn't find the guide you were looking for.</p>
        <Link href="/faq">
          <Button variant="outline">Return to Topics</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 space-y-8">
      <div>
        <Link href="/faq">
          <Button variant="ghost" className="mb-6 pl-0 hover:bg-transparent text-muted-foreground hover:text-foreground text-lg">
            <ArrowLeft className="w-5 h-5 mr-2" /> Back to Topics
          </Button>
        </Link>

        <div className="space-y-4">
          <div className="inline-flex items-center rounded-full border px-3 py-1 text-sm font-semibold text-primary bg-primary/5">
            {topic.category}
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-primary font-serif">
            {topic.title}
          </h1>
          <p className="text-xl text-muted-foreground leading-relaxed">
            {topic.description}
          </p>
        </div>
      </div>

      <div className="space-y-6 pt-4">
        <h2 className="text-2xl font-bold font-serif flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-primary" />
          Step-by-step Guide
        </h2>

        <div className="space-y-4">
          {topic.steps?.map((step, index) => (
            <Card key={index} className="border-none shadow-sm bg-card hover:shadow-md transition-shadow">
              <CardContent className="p-6 flex gap-4">
                <div className="shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary font-bold text-xl font-serif">
                  {index + 1}
                </div>
                <div className="pt-1.5 text-lg leading-relaxed">
                  {step}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Card className="bg-primary/5 border-primary/20 mt-12">
        <CardContent className="p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-primary mx-auto" />
          <h3 className="text-2xl font-bold font-serif text-primary">Still need help?</h3>
          <p className="text-lg text-muted-foreground mb-4">
            If these steps didn't quite work for you, I'm happy to help you personally.
          </p>
          <Link href="/ask">
            <Button size="lg" className="text-lg px-8 rounded-full">
              Ask Me Directly
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
