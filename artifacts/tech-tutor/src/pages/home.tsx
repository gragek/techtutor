import { Link, useLocation } from "wouter";
import { HelpCircle, ArrowRight, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useListFaqTopics, useListOpenaiConversations } from "@workspace/api-client-react";

export default function Home() {
  const [, setLocation] = useLocation();
  const { data: topics, isLoading: topicsLoading } = useListFaqTopics();
  const { data: conversations, isLoading: convLoading } = useListOpenaiConversations();

  const recentConversations = conversations?.slice(0, 2) || [];
  const topTopics = topics?.slice(0, 4) || [];

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl md:text-5xl font-bold text-primary">
          Welcome to Tech Tutor
        </h1>
        <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl leading-relaxed">
          I'm your patient technology companion. I'm here to help you understand your devices, step by step, at your own pace.
        </p>
      </div>

      <Card className="bg-primary text-primary-foreground border-none overflow-hidden relative">
        <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none">
          <HelpCircle className="w-64 h-64 -mb-16 -mr-16" />
        </div>
        <CardContent className="p-6 md:p-10 flex flex-col sm:flex-row items-center justify-between gap-6 relative z-10">
          <div className="space-y-3">
            <h2 className="text-2xl md:text-3xl font-bold">Have a question?</h2>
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
            <HelpCircle className="w-6 h-6 mr-2" />
            Ask for Help
          </Button>
        </CardContent>
      </Card>

      {recentConversations.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-serif font-bold text-primary">Recent Questions</h2>
            <Button variant="ghost" onClick={() => setLocation("/history")} className="text-lg">
              View All <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </div>
          <div className="grid gap-3">
            {recentConversations.map((conv) => (
              <Link key={conv.id} href={`/ask/${conv.id}`}>
                <Card className="hover:border-primary/50 transition-colors cursor-pointer hover-elevate">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="bg-muted p-3 rounded-full text-primary">
                      <MessageCircle className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-lg font-medium truncate">{conv.title}</p>
                      <p className="text-muted-foreground text-sm">
                        {new Date(conv.createdAt).toLocaleDateString(undefined, { 
                          month: 'short', day: 'numeric', year: 'numeric' 
                        })}
                      </p>
                    </div>
                    <ArrowRight className="w-6 h-6 text-muted-foreground" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-serif font-bold text-primary">Common Topics</h2>
          <Button variant="ghost" onClick={() => setLocation("/faq")} className="text-lg">
            View All <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
        
        {topicsLoading ? (
          <div className="grid sm:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map(i => (
              <Card key={i} className="h-32 animate-pulse bg-muted" />
            ))}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {topTopics.map((topic) => (
              <Link key={topic.id} href={`/faq/${topic.id}`}>
                <Card className="h-full hover:border-primary/50 transition-colors cursor-pointer hover-elevate group">
                  <CardContent className="p-6 space-y-3">
                    <div className="flex items-start justify-between">
                      <h3 className="text-xl font-bold group-hover:text-primary transition-colors">
                        {topic.title}
                      </h3>
                      <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                    <p className="text-muted-foreground line-clamp-2 text-lg">
                      {topic.description}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
