import { useMemo, useState } from "react";
import { Link } from "wouter";
import { useListFaqTopics } from "@workspace/api-client-react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ArrowRight,
  Wifi,
  Mail,
  Video,
  Printer,
  KeyRound,
  Smartphone,
  BookOpen,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { QueryErrorPanel, queryErrorMessage } from "@/components/query-error-panel";
import { useRouteMeta } from "@/hooks/use-route-meta";
import { cn } from "@/lib/utils";

// Map category string to an icon
const getCategoryIcon = (category: string) => {
  const c = category.toLowerCase();
  if (c.includes("internet") || c.includes("wifi") || c.includes("wi-fi"))
    return <Wifi className="w-8 h-8" aria-hidden />;
  if (c.includes("email")) return <Mail className="w-8 h-8" aria-hidden />;
  if (c.includes("video") || c.includes("zoom")) return <Video className="w-8 h-8" aria-hidden />;
  if (c.includes("print")) return <Printer className="w-8 h-8" aria-hidden />;
  if (c.includes("password") || c.includes("security"))
    return <KeyRound className="w-8 h-8" aria-hidden />;
  if (c.includes("phone") || c.includes("mobile"))
    return <Smartphone className="w-8 h-8" aria-hidden />;
  return <BookOpen className="w-8 h-8" aria-hidden />;
};

export default function FaqList() {
  useRouteMeta("Topics");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const {
    data: topics,
    isLoading,
    isError,
    error,
    refetch,
  } = useListFaqTopics();

  const categories = useMemo(() => {
    if (!topics?.length) return [];
    return [...new Set(topics.map((t) => t.category))].sort();
  }, [topics]);

  const filteredTopics = useMemo(() => {
    if (!topics?.length) return [];
    const q = search.trim().toLowerCase();
    return topics.filter((t) => {
      if (categoryFilter !== "all" && t.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [topics, search, categoryFilter]);

  const topicsByCategory = useMemo(() => {
    return filteredTopics.reduce(
      (acc, topic) => {
        if (!acc[topic.category]) acc[topic.category] = [];
        acc[topic.category].push(topic);
        return acc;
      },
      {} as Record<string, typeof filteredTopics>,
    );
  }, [filteredTopics]);

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold text-primary font-serif">Common Topics</h1>
        <p className="text-xl text-muted-foreground">
          Browse our collection of simple, step-by-step guides for everyday technology tasks.
        </p>
      </div>

      {topics && topics.length > 0 && (
        <div className="space-y-4">
          <div className="relative">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topics…"
              className="pl-12 text-lg rounded-xl h-12"
              aria-label="Search topics"
            />
          </div>
          {categories.length > 1 ? (
            <div className="space-y-2">
              <Label className="text-base">Category</Label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setCategoryFilter("all")}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-medium border transition-colors",
                    categoryFilter === "all"
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card hover:bg-muted",
                  )}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={cn(
                      "rounded-full px-4 py-2 text-sm font-medium border transition-colors",
                      categoryFilter === cat
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card hover:bg-muted",
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {isError ? (
        <QueryErrorPanel
          title="Could not load topics"
          message={queryErrorMessage(error)}
          onRetry={() => void refetch()}
        />
      ) : isLoading ? (
        <div className="space-y-8" aria-busy="true" aria-label="Loading topics">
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
      ) : !topics || topics.length === 0 ? (
        <Card className="border-dashed bg-muted/40">
          <CardContent className="p-10 md:p-12 text-center space-y-4">
            <BookOpen className="w-14 h-14 text-muted-foreground mx-auto opacity-70" aria-hidden />
            <h2 className="text-2xl font-serif font-bold text-foreground">No guides yet</h2>
            <p className="text-lg text-muted-foreground max-w-lg mx-auto leading-relaxed">
              Guides will show up here when they are published. You can still open{" "}
              <span className="font-medium text-foreground">Ask</span> in the navigation and describe
              what you are trying to do.
            </p>
            <Button asChild size="lg" className="mt-2 rounded-full text-lg">
              <Link href="/ask">Ask for help</Link>
            </Button>
          </CardContent>
        </Card>
      ) : filteredTopics.length === 0 ? (
        <Card className="border-dashed bg-muted/40">
          <CardContent className="p-10 text-center space-y-3">
            <p className="text-lg text-muted-foreground">No topics match your search.</p>
            <Button type="button" variant="outline" onClick={() => { setSearch(""); setCategoryFilter("all"); }}>
              Clear filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-10">
          {Object.entries(topicsByCategory).map(([category, categoryTopics]) => (
            <div key={category} className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="text-primary">{getCategoryIcon(category)}</div>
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
                          <p className="text-muted-foreground text-lg line-clamp-2">{topic.description}</p>
                        </div>
                        <div className="flex items-center text-primary font-medium text-lg">
                          Read Guide{" "}
                          <ArrowRight
                            className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1"
                            aria-hidden
                          />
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
