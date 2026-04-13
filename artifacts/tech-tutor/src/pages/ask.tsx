import { useState, useRef, useEffect, useCallback } from "react";
import { useRoute, useLocation } from "wouter";
import { Mic, Send, Volume2, Square, Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { 
  useCreateOpenaiConversation, 
  useGetOpenaiConversation,
  getGetOpenaiConversationQueryKey,
  useListOpenaiMessages,
  getListOpenaiMessagesQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useSettingsStore } from "@/lib/settings-store";
import { cn } from "@/lib/utils";

// Types
type Role = "user" | "assistant";
type Message = {
  id: string | number;
  role: Role;
  content: string;
};

export default function Ask() {
  const [, params] = useRoute("/ask/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { ttsEnabled, developerMode, customApiKey } = useSettingsStore();
  
  const conversationId = params?.id ? parseInt(params.id) : null;
  
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentStreamMessage, setCurrentStreamMessage] = useState("");
  
  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | number | null>(null);

  // Queries & Mutations
  const { data: conversationData, isLoading: isLoadingConv } = useGetOpenaiConversation(conversationId || 0, {
    query: { enabled: !!conversationId }
  });
  
  const createConv = useCreateOpenaiConversation();

  // Load existing messages
  useEffect(() => {
    if (conversationData?.messages) {
      setMessages(conversationData.messages.map(m => ({
        id: m.id,
        role: m.role as Role,
        content: m.content
      })));
    } else if (!conversationId) {
      setMessages([{
        id: "greeting",
        role: "assistant",
        content: "Hello there! I'm here to help you with technology. What can I assist you with today? I'll explain everything step by step."
      }]);
    }
  }, [conversationData, conversationId]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, currentStreamMessage]);

  // Speech Recognition Setup
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      
      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }
        
        if (finalTranscript) {
          setInput(prev => prev ? `${prev} ${finalTranscript}` : finalTranscript);
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
        if (event.error !== 'no-speech') {
          toast({
            title: "Microphone error",
            description: "There was a problem using the microphone. Please try typing instead.",
            variant: "destructive"
          });
        }
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, [toast]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
          setIsListening(true);
        } catch (e) {
          console.error("Error starting recognition:", e);
        }
      } else {
        toast({
          title: "Not supported",
          description: "Voice input is not supported in this browser.",
        });
      }
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isStreaming) return;

    const userText = input.trim();
    setInput("");
    
    // Add temp user message
    const tempUserMsgId = Date.now().toString();
    setMessages(prev => [...prev, { id: tempUserMsgId, role: "user", content: userText }]);
    
    let activeConvId = conversationId;
    
    try {
      // Create conversation if it doesn't exist
      if (!activeConvId) {
        const newConv = await createConv.mutateAsync({ data: { title: userText.substring(0, 30) + "..." } });
        activeConvId = newConv.id;
        // Don't navigate yet, keep in state to avoid remount
        setLocation(`/ask/${activeConvId}`, { replace: true });
      }

      setIsStreaming(true);
      setCurrentStreamMessage("");

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (developerMode && customApiKey) {
        headers["X-Custom-API-Key"] = customApiKey;
      }

      const response = await fetch(`${import.meta.env.BASE_URL}api/openai/conversations/${activeConvId}/messages`, {
        method: "POST",
        headers,
        body: JSON.stringify({ content: userText })
      });

      if (!response.ok) throw new Error("Failed to send message");
      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      
      let fullAssistantMessage = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");
        
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.replace("data: ", "").trim();
            if (!dataStr) continue;
            
            try {
              const data = JSON.parse(dataStr);
              if (data.content) {
                fullAssistantMessage += data.content;
                setCurrentStreamMessage(fullAssistantMessage);
              }
              if (data.done) {
                // Finished streaming
                break;
              }
            } catch (e) {
              console.error("Error parsing SSE data", e);
            }
          }
        }
      }

      // Add final assistant message
      if (fullAssistantMessage) {
        setMessages(prev => [...prev, { 
          id: Date.now().toString(), 
          role: "assistant", 
          content: fullAssistantMessage 
        }]);
      }

      // Refresh data
      queryClient.invalidateQueries({ queryKey: getGetOpenaiConversationQueryKey(activeConvId) });
      queryClient.invalidateQueries({ queryKey: getListOpenaiMessagesQueryKey(activeConvId) });

    } catch (error) {
      console.error("Send error:", error);
      toast({
        title: "Connection error",
        description: "I had trouble connecting. Please try again.",
        variant: "destructive"
      });
      // Remove temp user message if failed completely
      setMessages(prev => prev.filter(m => m.id !== tempUserMsgId));
    } finally {
      setIsStreaming(false);
      setCurrentStreamMessage("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const playTTS = async (text: string, messageId: string | number) => {
    if (playingAudioId === messageId) {
      audioRef.current?.pause();
      setPlayingAudioId(null);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }

    setPlayingAudioId(messageId);
    
    try {
      const ttsHeaders: Record<string, string> = { "Content-Type": "application/json" };
      if (developerMode && customApiKey) {
        ttsHeaders["X-Custom-API-Key"] = customApiKey;
      }

      const response = await fetch(`${import.meta.env.BASE_URL}api/openai/tts`, {
        method: "POST",
        headers: ttsHeaders,
        body: JSON.stringify({ text })
      });
      
      if (!response.ok) throw new Error("TTS failed");
      
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      
      const audio = new Audio(url);
      audioRef.current = audio;
      
      audio.onended = () => {
        setPlayingAudioId(null);
        URL.revokeObjectURL(url);
      };
      
      await audio.play();
    } catch (error) {
      console.error("TTS error:", error);
      toast({
        title: "Audio error",
        description: "Could not play audio at this time.",
        variant: "destructive"
      });
      setPlayingAudioId(null);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-73px)] md:h-screen max-w-4xl mx-auto w-full">
      {/* Header */}
      <div className="px-4 py-4 md:py-6 border-b bg-background sticky top-0 z-10">
        <h1 className="text-2xl font-serif font-bold text-primary">Ask for Help</h1>
        <p className="text-muted-foreground">Type or speak your question below.</p>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {isLoadingConv ? (
          <div className="flex justify-center items-center h-full">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={cn(
                  "flex w-full",
                  msg.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                <div 
                  className={cn(
                    "max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-4",
                    msg.role === "user" 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-card border shadow-sm"
                  )}
                >
                  <div className="whitespace-pre-wrap text-lg leading-relaxed">
                    {msg.content}
                  </div>
                  
                  {msg.role === "assistant" && ttsEnabled && (
                    <div className="mt-3 pt-3 border-t flex justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => playTTS(msg.content, msg.id)}
                        className="text-primary hover:bg-primary/10 hover:text-primary rounded-full"
                      >
                        {playingAudioId === msg.id ? (
                          <><Square className="w-4 h-4 mr-2" /> Stop Audio</>
                        ) : (
                          <><Volume2 className="w-4 h-4 mr-2" /> Read Aloud</>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isStreaming && currentStreamMessage && (
              <div className="flex w-full justify-start">
                <div className="max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-4 bg-card border shadow-sm">
                  <div className="whitespace-pre-wrap text-lg leading-relaxed">
                    {currentStreamMessage}
                    <span className="inline-block w-2 h-5 ml-1 bg-primary animate-pulse" />
                  </div>
                </div>
              </div>
            )}
            
            {isStreaming && !currentStreamMessage && (
              <div className="flex w-full justify-start">
                <div className="max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-4 bg-card border shadow-sm flex items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  <span className="text-muted-foreground">Thinking...</span>
                </div>
              </div>
            )}
            
            <div ref={bottomRef} className="h-4" />
          </>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-background border-t">
        <div className="flex items-end gap-3 max-w-4xl mx-auto">
          <Button
            type="button"
            variant={isListening ? "destructive" : "secondary"}
            size="icon"
            className={cn("h-14 w-14 shrink-0 rounded-full", isListening && "animate-pulse")}
            onClick={toggleListening}
          >
            {isListening ? <Square className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </Button>
          
          <div className="flex-1 relative">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isListening ? "Listening..." : "Type your question here..."}
              className="min-h-[56px] resize-none rounded-3xl py-4 px-5 text-lg shadow-sm focus-visible:ring-primary pr-14"
              rows={1}
              disabled={isStreaming}
            />
          </div>

          <Button
            onClick={handleSend}
            disabled={!input.trim() || isStreaming || isListening}
            size="icon"
            className="h-14 w-14 shrink-0 rounded-full"
          >
            {isStreaming ? <Loader2 className="w-6 h-6 animate-spin" /> : <Send className="w-6 h-6" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
