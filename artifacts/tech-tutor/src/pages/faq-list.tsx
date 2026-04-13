import { Link } from "wouter";
import { useListFaqTopics } from "@workspace/api-client-react";
import { ArrowRight, Wifi, Mail, Video, Printer, KeyRound, Smartphone, BookOpen, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// Map category string to an icon
const getCategoryIcon = (category: string) => {
  const c = category.toLowerCase();
  if (c.includes('internet') || c.includes('wifi') || c.includes('wi-fi')) return <Wifi className="w-8 h-8" />;
  if (c.includes('email')) return <Mail className="w-8 h-8" />;
  if (c.includes('video') || c.includes('zoom')) return <Video className="w-8 h-8" />;
  if (c.includes('print')) return <Printer className="w-8 h-8" />;
  if (c.includes('password') || c.includes('security')) return <KeyRound className="w-8 h-8" />;
  if (c.includes('phone') || c.includes('mobile')) return <Smartphone className="w-8 h-8" />;
  return <BookOpen className="w-8 h-8" />;
};

export default function FaqList() {
  const { data: topics, isLoading } = useListFaqTopics();

  // Group topics by category
  const topicsByCategory = topics?.reduce((acc, topic) => {
    if (!acc[topic.category]) {
      acc[topic.category] = [];
    }
    acc[topic.category].push(topic);
    return acc;
  }, {} as Record<string, typeof topics>) || {};

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold text-primary font-serif">
          Common Topics
        </h1>
        <p className="text-xl text-muted-foreground">
          Browse our collection of simple, step-by-step guides for everyday technology tasks.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-8">
          {[1, 2].map((group) => (
            <div key={group} className="space-y-4">
              <Skeleton className="h-8 w-48" />
              <div className="grid sm:grid-cols-2 gap-4">
                <Skeleton className="h-32 rounded-xl" />
                <Skeleton className="h-32 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-10">
          {Object.entries(topicsByCategory).map(([category, categoryTopics]) => (
            <div key={category} className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="text-primary">
                  {getCategoryIcon(category)}
                </div>
                <h2 className="text-2xl font-bold font-serif">{category}</h2>
              </div>
              
              <div className="grid sm:grid-cols-2 gap-4">
                {categoryTopics.map((topic) => (
                  <Link key={topic.id} href={`/faq/${topic.id}`}>
                    <Card className="h-full hover:border-primary/50 transition-colors cursor-pointer hover-elevate group">
                      <CardContent className="p-6 flex flex-col h-full justify-between gap-4">
                        <div className="space-y-2">
                          <h3 className="text-xl font-bold group-hover:text-primary transition-colors">
                            {topic.title}
                          </h3>
                          <p className="text-muted-foreground text-lg line-clamp-2">
                            {topic.description}
                          </p>
                        </div>
                        <div className="flex items-center text-primary font-medium text-lg">
                          Read Guide <ArrowRight className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1" />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
