import { Link } from "wouter";
import { useListOpenaiConversations, useDeleteOpenaiConversation, getListOpenaiConversationsQueryKey } from "@workspace/api-client-react";
import { MessageCircle, ArrowRight, Clock, Trash2, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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

export default function History() {
  const { data: conversations, isLoading } = useListOpenaiConversations();
  const deleteMutation = useDeleteOpenaiConversation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    try {
      await deleteMutation.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
      toast({
        title: "Conversation deleted",
        description: "The conversation has been removed from your history.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Could not delete the conversation.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold text-primary font-serif">
          Conversation History
        </h1>
        <p className="text-xl text-muted-foreground">
          Review past questions you've asked and the guidance you received.
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : !conversations || conversations.length === 0 ? (
        <Card className="bg-muted/50 border-dashed border-2">
          <CardContent className="p-12 text-center space-y-4">
            <Clock className="w-16 h-16 text-muted-foreground mx-auto opacity-50" />
            <h3 className="text-2xl font-serif font-bold text-muted-foreground">No history yet</h3>
            <p className="text-lg text-muted-foreground">
              When you ask questions, they will appear here so you can easily review them later.
            </p>
            <div className="pt-4">
              <Link href="/ask">
                <Button size="lg" className="rounded-full text-lg">Ask a Question</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {conversations.map((conv) => (
            <Link key={conv.id} href={`/ask/${conv.id}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer group relative">
                <CardContent className="p-6 flex items-center gap-6">
                  <div className="hidden sm:flex bg-primary/10 p-4 rounded-full text-primary shrink-0">
                    <MessageCircle className="w-8 h-8" />
                  </div>
                  
                  <div className="flex-1 min-w-0 pr-12">
                    <h3 className="text-xl font-bold text-foreground mb-1 truncate">
                      {conv.title}
                    </h3>
                    <p className="text-muted-foreground text-lg flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      {new Date(conv.createdAt).toLocaleDateString(undefined, { 
                        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
                      })}
                    </p>
                  </div>

                  <div className="absolute right-4 flex items-center gap-2">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10 z-10"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Trash2 className="w-5 h-5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
                          <AlertDialogDescription className="text-lg">
                            This will permanently remove this conversation from your history. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="text-lg">Cancel</AlertDialogCancel>
                          <AlertDialogAction 
                            onClick={(e) => handleDelete(conv.id, e as any)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90 text-lg"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>

                    <div className="text-muted-foreground group-hover:text-primary transition-colors p-2">
                      <ArrowRight className="w-6 h-6" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
