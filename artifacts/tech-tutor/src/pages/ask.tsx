import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useLocation, Link } from "wouter";
import {
  Mic,
  Send,
  Volume2,
  Square,
  Loader2,
  ImagePlus,
  X,
  ThumbsUp,
  ThumbsDown,
  FileText,
  Copy,
  Printer,
  Share2,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import {
  useCreateOpenaiConversation,
  useGetOpenaiConversation,
  useUpdateOpenaiConversation,
  useCreateConversationShare,
  getGetOpenaiConversationQueryKey,
  getListOpenaiMessagesQueryKey,
  getListOpenaiConversationsQueryKey,
  submitOpenaiMessageFeedback,
  ApiError,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useSettingsStore, type AnswerMode } from "@/lib/settings-store";
import { cn } from "@/lib/utils";
import { ChatMarkdown } from "@/components/chat-markdown";
import { QueryErrorPanel, queryErrorMessage } from "@/components/query-error-panel";
import { ConversationTitleEditor } from "@/components/conversation-title-editor";
import { AssistantContent } from "@/components/assistant-content";
import { ScamSafetyBanner } from "@/components/scam-safety-banner";
import { UsagePaywallDialog } from "@/components/usage-paywall";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { friendlyRateLimitToastDescription } from "@/lib/http-error-messages";
import {
  consumeAskSeed,
  readDraft,
  writeDraft,
  clearDraft,
  markdownToPlainText,
  printAssistantAnswer,
} from "@/lib/local-persistence";
import { downloadConversationExport } from "@/lib/export-conversation";

const MAX_IMAGES_PER_MESSAGE = 6;
const MAX_IMAGE_FILE_BYTES = 3 * 1024 * 1024;
const MAX_PDF_PER_MESSAGE = 2;
const MAX_PDF_FILE_BYTES = 2 * 1024 * 1024;

type Role = "user" | "assistant";
type ImageAttachment = { type: "image"; mediaType: string; data: string };
type PdfAttachment = {
  type: "pdf";
  mediaType: string;
  extractedText: string;
  fileName?: string;
};
type Att = ImageAttachment | PdfAttachment;

type ChatRow = {
  id: string | number;
  role: Role;
  content: string;
  attachments?: Att[] | null;
  userFeedback?: number | null;
};

async function readHttpErrorDetail(response: Response): Promise<string> {
  const ct = response.headers.get("content-type") ?? "";
  try {
    if (ct.includes("application/json")) {
      const j = (await response.json()) as { error?: unknown };
      if (typeof j?.error === "string" && j.error.trim()) {
        return j.error.trim();
      }
    } else {
      const text = (await response.text()).trim();
      if (text.length > 0 && text.length <= 400) {
        return text;
      }
    }
  } catch {
    /* ignore parse failures */
  }
  return `Request failed (${response.status}).`;
}

function fileToDataUrlPart(file: File): Promise<{ mediaType: string; data: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const m = result.match(/^data:([^;]+);base64,(.+)$/);
      if (!m) {
        reject(new Error("Could not read file"));
        return;
      }
      resolve({ mediaType: m[1], data: m[2] });
    };
    reader.onerror = () => reject(reader.error ?? new Error("Read failed"));
    reader.readAsDataURL(file);
  });
}

function stripMarkdownForTts(text: string): string {
  return text
    .replace(/<!--IMG:\d+-->/g, "")
    .replace(/!\[[^\]]*]\(data:image\/[^)]*\)/g, "")
    .replace(/!\[[^\]]*]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/[`>*_#|~-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function mapApiAttachments(raw: unknown[] | null | undefined): Att[] | null {
  if (!raw?.length) return null;
  return raw.map((x) => {
    const o = x as Record<string, unknown>;
    if (o.type === "pdf") {
      return {
        type: "pdf" as const,
        mediaType: String(o.mediaType ?? "application/pdf"),
        extractedText: String(o.extractedText ?? ""),
      };
    }
    const data =
      typeof o.data === "string" && o.data.length > 0 ? o.data : undefined;
    const mediaType =
      typeof o.mediaType === "string" && o.mediaType.length > 0
        ? o.mediaType
        : "image/jpeg";
    return {
      type: "image" as const,
      mediaType,
      data: data ?? "",
    };
  });
}

const IMG_PLACEHOLDER_RE = /<!--IMG:(\d+)-->/g;
const MD_DATA_IMAGE_RE = /!\[([^\]]*)\]\(data:image\/[^)]+\)/g;

function splitContentIntoParts(
  content: string,
  images: { src: string; alt: string }[],
): { type: "text" | "image"; value: string; alt?: string }[] {
  const combinedRe = /(?:<!--IMG:(\d+)-->|!\[([^\]]*)\]\((data:image\/[^)]+)\))/g;
  const parts: { type: "text" | "image"; value: string; alt?: string }[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = combinedRe.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: "text", value: content.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined) {
      const imgIdx = parseInt(match[1], 10);
      if (images[imgIdx]) {
        parts.push({ type: "image", value: images[imgIdx].src, alt: images[imgIdx].alt });
      }
    } else if (match[3]) {
      parts.push({ type: "image", value: match[3], alt: match[2] || "Generated image" });
    }
    lastIndex = combinedRe.lastIndex;
  }
  if (lastIndex < content.length) {
    parts.push({ type: "text", value: content.slice(lastIndex) });
  }
  return parts;
}

function ContentWithImages({
  content,
  images = [],
  className,
  variant,
}: {
  content: string;
  images?: { src: string; alt: string }[];
  className?: string;
  variant?: "default" | "user";
}) {
  const parts = splitContentIntoParts(content, images);

  if (parts.length === 0 || (parts.length === 1 && parts[0].type === "text")) {
    return <ChatMarkdown className={className} variant={variant}>{content}</ChatMarkdown>;
  }

  return (
    <>
      {parts.map((part, i) =>
        part.type === "image" ? (
          <img
            key={i}
            src={part.value}
            alt={part.alt ?? "Generated image"}
            className="max-w-full rounded-lg border shadow-sm h-auto my-3"
            loading="lazy"
            decoding="async"
          />
        ) : (
          part.value.trim() ? (
            <ChatMarkdown key={i} className={className} variant={variant}>
              {part.value}
            </ChatMarkdown>
          ) : null
        ),
      )}
    </>
  );
}

export default function Ask() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const {
    ttsEnabled,
    developerMode,
    customApiKey,
    answerMode,
    setAnswerMode,
    suggestFollowUps,
    shareContextWithTutor,
    primaryDevices,
    skillLevel,
    accessibilityNotes,
    tonePreference,
    languageHint,
  } = useSettingsStore();

  const askMatch = /^\/ask\/(.+)$/.exec(location);
  const rawConversationId = askMatch?.[1];
  const conversationId =
    rawConversationId && /^\d+$/.test(rawConversationId)
      ? parseInt(rawConversationId, 10)
      : null;
  const invalidConversationParam =
    Boolean(rawConversationId) && conversationId === null;

  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [pendingPdfs, setPendingPdfs] = useState<File[]>([]);
  const [messages, setMessages] = useState<ChatRow[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentStreamMessage, setCurrentStreamMessage] = useState("");
  const [streamImageList, setStreamImageList] = useState<{ src: string; alt: string }[]>([]);
  const [followUpSuggestions, setFollowUpSuggestions] = useState<string[]>([]);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallMessage, setPaywallMessage] = useState<string | undefined>();
  const [seedTopicTitle, setSeedTopicTitle] = useState<string | null>(null);
  const draftConvLoadedRef = useRef<number | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | number | null>(null);

  const {
    data: conversationData,
    isLoading: isLoadingConv,
    isError: isConvError,
    error: convError,
    refetch: refetchConversation,
  } = useGetOpenaiConversation(conversationId || 0, {
    query: {
      enabled: !!conversationId,
      queryKey: getGetOpenaiConversationQueryKey(conversationId || 0),
    },
  });

  const createConv = useCreateOpenaiConversation();
  const updateConv = useUpdateOpenaiConversation();
  const createShare = useCreateConversationShare();
  const isOnline = useOnlineStatus();

  const blockComposer =
    invalidConversationParam || (Boolean(conversationId) && isConvError) || !isOnline;

  useEffect(() => {
    draftConvLoadedRef.current = null;
    if (!conversationId) {
      const seed = consumeAskSeed();
      if (seed) {
        setInput(seed.message);
        setSeedTopicTitle(seed.topicTitle ?? null);
        return;
      }
      setSeedTopicTitle(null);
      const saved = readDraft(null);
      if (saved) setInput(saved);
    } else {
      setSeedTopicTitle(null);
    }
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId || !conversationData) return;
    if (draftConvLoadedRef.current === conversationId) return;
    draftConvLoadedRef.current = conversationId;
    const saved = readDraft(conversationId);
    if (saved) setInput(saved);
  }, [conversationId, conversationData]);

  useEffect(() => {
    if (blockComposer || isStreaming) return;
    const handle = window.setTimeout(() => {
      writeDraft(conversationId, input);
    }, 400);
    return () => window.clearTimeout(handle);
  }, [input, conversationId, blockComposer, isStreaming]);

  useEffect(() => {
    if (conversationData?.messages) {
      setMessages(
        conversationData.messages.map((m) => ({
          id: m.id,
          role: m.role as Role,
          content: m.content,
          attachments: mapApiAttachments(m.attachments as unknown[]),
          userFeedback: m.userFeedback ?? null,
        })),
      );
    } else if (!conversationId) {
      setMessages([
        {
          id: "greeting",
          role: "assistant",
          content:
            "Hello! Ask anything in plain language, use the **microphone**, add **photos**, or attach a **PDF** (letter or instructions). I can pull in our built-in help topics when they match, give quick or detailed answers, and suggest what to ask next.",
        },
      ]);
    } else if (isConvError) {
      setMessages([]);
    }
  }, [conversationData, conversationId, isConvError]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, currentStreamMessage, followUpSuggestions]);

  const pendingPreviewUrls = useMemo(
    () => pendingFiles.map((f) => URL.createObjectURL(f)),
    [pendingFiles],
  );

  useEffect(() => {
    return () => {
      for (const u of pendingPreviewUrls) URL.revokeObjectURL(u);
    };
  }, [pendingPreviewUrls]);

  useEffect(() => {
    const SpeechRecognitionCtor =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
    if (SpeechRecognitionCtor) {
      recognitionRef.current = new SpeechRecognitionCtor();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event: any) => {
        let finalTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          }
        }
        if (finalTranscript) {
          setInput((prev) => (prev ? `${prev} ${finalTranscript}` : finalTranscript));
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
        if (event.error !== "no-speech") {
          toast({
            title: "Microphone error",
            description: "There was a problem using the microphone. Please try typing instead.",
            variant: "destructive",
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
    } else if (recognitionRef.current) {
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
  };

  const onFilesChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list?.length) return;
    const nextImg = [...pendingFiles];
    const nextPdf = [...pendingPdfs];
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      if (f.type === "application/pdf") {
        if (f.size > MAX_PDF_FILE_BYTES) {
          toast({
            title: "PDF too large",
            description: `${f.name} must be under 2MB.`,
            variant: "destructive",
          });
          continue;
        }
        if (nextPdf.length >= MAX_PDF_PER_MESSAGE) break;
        nextPdf.push(f);
      } else if (f.type.startsWith("image/")) {
        if (f.size > MAX_IMAGE_FILE_BYTES) {
          toast({
            title: "Image too large",
            description: `${f.name} must be under 3MB.`,
            variant: "destructive",
          });
          continue;
        }
        if (nextImg.length >= MAX_IMAGES_PER_MESSAGE) break;
        nextImg.push(f);
      }
    }
    setPendingFiles(nextImg);
    setPendingPdfs(nextPdf);
    e.target.value = "";
  };

  const removePendingFile = (index: number) => {
    setPendingFiles((p) => p.filter((_, i) => i !== index));
  };

  const removePendingPdf = (index: number) => {
    setPendingPdfs((p) => p.filter((_, i) => i !== index));
  };

  const buildAuthHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = {};
    if (developerMode && customApiKey) {
      h["X-Custom-API-Key"] = customApiKey;
    }
    return h;
  }, [developerMode, customApiKey]);

  const sendFeedback = useCallback(
    async (messageId: number, rating: 1 | -1) => {
      try {
        await submitOpenaiMessageFeedback(
          messageId,
          { rating },
          { headers: { "Content-Type": "application/json", ...buildAuthHeaders() } },
        );
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, userFeedback: rating } : m)),
        );
      } catch {
        toast({
          title: "Could not save feedback",
          variant: "destructive",
        });
      }
    },
    [buildAuthHeaders, toast],
  );

  const canSend =
    input.trim() || pendingFiles.length > 0 || pendingPdfs.length > 0;

  const handleSend = async () => {
    if (!canSend || isStreaming || blockComposer) return;

    const userText = input.trim();
    const filesSnapshot = [...pendingFiles];
    const pdfsSnapshot = [...pendingPdfs];
    setInput("");
    clearDraft(conversationId);
    setPendingFiles([]);
    setPendingPdfs([]);
    setFollowUpSuggestions([]);
    setSeedTopicTitle(null);

    let imageParts: { mediaType: string; data: string }[] = [];
    let pdfParts: { mediaType: "application/pdf"; data: string }[] = [];

    try {
      imageParts = await Promise.all(filesSnapshot.map(fileToDataUrlPart));
      for (const f of pdfsSnapshot) {
        const p = await fileToDataUrlPart(f);
        if (p.mediaType !== "application/pdf") {
          throw new Error("Invalid PDF");
        }
        pdfParts.push({ mediaType: "application/pdf", data: p.data });
      }
    } catch {
      toast({
        title: "Could not read attachment",
        description: "Try another file.",
        variant: "destructive",
      });
      setPendingFiles(filesSnapshot);
      setPendingPdfs(pdfsSnapshot);
      setInput(userText);
      return;
    }

    const attachmentsForUi: Att[] = [
      ...imageParts.map(
        (p) =>
          ({
            type: "image",
            mediaType: p.mediaType,
            data: p.data,
          }) satisfies ImageAttachment,
      ),
      ...pdfsSnapshot.map(
        (f, i) =>
          ({
            type: "pdf",
            mediaType: "application/pdf",
            extractedText: f.name || `Document ${i + 1}`,
            fileName: f.name,
          }) satisfies PdfAttachment,
      ),
    ];

    const tempUserMsgId = Date.now().toString();
    setMessages((prev) => [
      ...prev,
      {
        id: tempUserMsgId,
        role: "user",
        content:
          userText ||
          (attachmentsForUi.length
            ? imageParts.length && pdfParts.length
              ? "📷📄 Shared photo(s) and a document"
              : imageParts.length
                ? "📷 Shared a photo"
                : "📄 Shared a document"
            : ""),
        attachments: attachmentsForUi.length ? attachmentsForUi : undefined,
      },
    ]);

    let activeConvId = conversationId;

    try {
      if (!activeConvId) {
        const titleSeed =
          userText.trim() ||
          (imageParts.length ? "Photo question" : "") ||
          (pdfParts.length ? "Document question" : "") ||
          "New chat";
        const title = titleSeed.length > 30 ? `${titleSeed.slice(0, 30)}...` : titleSeed;
        const newConv = await createConv.mutateAsync({ data: { title } });
        activeConvId = newConv.id;
        setLocation(`/ask/${activeConvId}`, { replace: true });
      }

      setIsStreaming(true);
      setCurrentStreamMessage("");

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...buildAuthHeaders(),
      };

      const userProfile =
        shareContextWithTutor
          ? {
              devices: primaryDevices.trim() || undefined,
              skillLevel,
              accessibilityNotes: accessibilityNotes.trim() || undefined,
              tonePreference,
              languageHint: languageHint.trim() || undefined,
              shareContextWithTutor: true,
            }
          : { shareContextWithTutor: false as const };

      const response = await fetch(
        `${import.meta.env.BASE_URL}api/openai/conversations/${activeConvId}/messages`,
        {
          method: "POST",
          credentials: "include",
          headers,
          body: JSON.stringify({
            content: userText,
            ...(imageParts.length ? { images: imageParts } : {}),
            ...(pdfParts.length ? { documents: pdfParts } : {}),
            answerMode,
            suggestFollowUps,
            userProfile,
          }),
        },
      );

      if (!response.ok) {
        if (response.status === 402) {
          const detail = await readHttpErrorDetail(response);
          setPaywallMessage(detail);
          setPaywallOpen(true);
          setMessages((prev) => prev.filter((m) => m.id !== tempUserMsgId));
          return;
        }
        const detail = await readHttpErrorDetail(response);
        const title =
          response.status === 429
            ? "Too many requests"
            : response.status >= 500
              ? "Assistant unavailable"
              : "Could not send message";
        toast({
          title,
          description:
            response.status === 429 ? friendlyRateLimitToastDescription() : detail,
          variant: "destructive",
        });
        setMessages((prev) => prev.filter((m) => m.id !== tempUserMsgId));
        return;
      }
      if (!response.body) throw new Error("No response body from server");

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");

      let fullAssistantMessage = "";
      let buffer = "";
      const streamImages: { src: string; alt: string }[] = [];
      setStreamImageList([]);

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.replace("data: ", "").trim();
            if (!dataStr) continue;
            try {
              const data = JSON.parse(dataStr) as {
                content?: string;
                image?: string;
                imageAlt?: string;
                done?: boolean;
                followUps?: string[];
              };
              if (data.image) {
                const imgPlaceholder = `\n\n<!--IMG:${streamImages.length}-->\n\n`;
                streamImages.push({ src: data.image, alt: data.imageAlt ?? "Generated image" });
                fullAssistantMessage += imgPlaceholder;
                setStreamImageList([...streamImages]);
                setCurrentStreamMessage(fullAssistantMessage);
              }
              if (data.content) {
                fullAssistantMessage += data.content;
                setCurrentStreamMessage(fullAssistantMessage);
              }
              if (Array.isArray(data.followUps) && data.followUps.length > 0) {
                setFollowUpSuggestions(data.followUps.slice(0, 3));
              }
            } catch {
              console.error("Error parsing SSE data");
            }
          }
        }
      }

      if (fullAssistantMessage) {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            role: "assistant",
            content: fullAssistantMessage,
          },
        ]);
      }

      queryClient.invalidateQueries({ queryKey: getGetOpenaiConversationQueryKey(activeConvId) });
      queryClient.invalidateQueries({ queryKey: getListOpenaiMessagesQueryKey(activeConvId) });
      queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
    } catch (error) {
      console.error("Send error:", error);
      const msg = error instanceof Error ? error.message : String(error);
      const isLikelyNetwork =
        msg === "Failed to fetch" ||
        msg.includes("NetworkError") ||
        msg.includes("Network request failed") ||
        msg.includes("Load failed") ||
        msg.toLowerCase().includes("fetch failed");
      toast({
        title: isLikelyNetwork ? "Connection error" : "Something went wrong",
        description: isLikelyNetwork
          ? "I could not reach the server. Check that the app is running and try again."
          : msg,
        variant: "destructive",
      });
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsgId));
    } finally {
      setIsStreaming(false);
      setCurrentStreamMessage("");
      setStreamImageList([]);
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

    audioRef.current?.pause();
    setPlayingAudioId(messageId);

    try {
      const ttsHeaders: Record<string, string> = {
        "Content-Type": "application/json",
        ...buildAuthHeaders(),
      };

      const response = await fetch(`${import.meta.env.BASE_URL}api/openai/tts`, {
        method: "POST",
        credentials: "include",
        headers: ttsHeaders,
        body: JSON.stringify({ text }),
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
    } catch {
      toast({
        title: "Audio error",
        description: "Could not play audio at this time.",
        variant: "destructive",
      });
      setPlayingAudioId(null);
    }
  };

  const handleRenameConversation = async (title: string) => {
    if (!conversationId) return;
    await updateConv.mutateAsync({ id: conversationId, data: { title } });
    await queryClient.invalidateQueries({
      queryKey: getGetOpenaiConversationQueryKey(conversationId),
    });
    await queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
  };

  const handleShareConversation = async () => {
    if (!conversationId) return;
    try {
      const res = await createShare.mutateAsync({ id: conversationId });
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const url = `${window.location.origin}${base}${res.sharePath}`;
      await navigator.clipboard.writeText(url);
      toast({
        title: "Link copied",
        description: "Anyone with this link can read this chat for 30 days.",
      });
    } catch {
      toast({
        title: "Could not create link",
        description: "Try again in a moment.",
        variant: "destructive",
      });
    }
  };

  const handleExportConversation = () => {
    const title = conversationData?.title ?? "TechTutor chat";
    const rows =
      messages.length > 0
        ? messages
        : (conversationData?.messages?.map((m) => ({
            role: m.role,
            content: m.content,
          })) ?? []);
    if (rows.length === 0) {
      toast({
        title: "Nothing to export",
        description: "Send at least one message first.",
      });
      return;
    }
    downloadConversationExport(title, rows);
    toast({ title: "Download started", description: "Your chat was saved as a text file." });
  };

  const copyAssistantAnswer = async (content: string) => {
    const plain = markdownToPlainText(content);
    try {
      await navigator.clipboard.writeText(plain);
      toast({ title: "Copied", description: "Answer copied to your clipboard." });
    } catch {
      toast({
        title: "Could not copy",
        description: "Your browser blocked clipboard access.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-73px)] md:h-screen max-w-4xl mx-auto w-full">
      <div className="px-4 py-4 md:py-6 border-b bg-background sticky top-0 z-10 space-y-3">
        <div>
          {conversationId && conversationData?.title ? (
            <ConversationTitleEditor
              title={conversationData.title}
              onSave={handleRenameConversation}
              className="text-2xl font-serif font-bold text-primary"
              inputClassName="font-serif"
            />
          ) : (
            <h1 className="text-2xl font-serif font-bold text-primary">Ask for Help</h1>
          )}
          <p className="text-muted-foreground">
            Photos, PDFs, voice, or typing. Answers use help articles when they fit and match your settings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Label className="text-sm text-muted-foreground shrink-0">This chat:</Label>
          <RadioGroup
            value={answerMode}
            onValueChange={(v) => setAnswerMode(v as AnswerMode)}
            className="flex flex-wrap gap-4"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="quick" id="ask-quick" />
              <Label htmlFor="ask-quick" className="text-sm font-normal cursor-pointer">
                Quick answer
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="detailed" id="ask-detailed" />
              <Label htmlFor="ask-detailed" className="text-sm font-normal cursor-pointer">
                Full steps
              </Label>
            </div>
          </RadioGroup>
          {conversationId ? (
            <div className="flex flex-wrap gap-2 ml-auto">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                disabled={createShare.isPending}
                onClick={() => void handleShareConversation()}
              >
                <Share2 className="w-4 h-4 mr-1.5" />
                Share link
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={handleExportConversation}
              >
                <Download className="w-4 h-4 mr-1.5" />
                Export
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {invalidConversationParam ? (
          <div className="max-w-lg mx-auto space-y-4 py-8 text-center">
            <h2 className="text-xl font-semibold text-foreground">This chat link is not valid</h2>
            <p className="text-muted-foreground text-lg leading-relaxed">
              The address uses a conversation ID that is not recognized. Start a fresh question instead.
            </p>
            <Button size="lg" className="rounded-full" asChild>
              <Link href="/ask">Start a new question</Link>
            </Button>
          </div>
        ) : conversationId && isLoadingConv ? (
          <div
            className="flex justify-center items-center h-full min-h-[200px]"
            aria-busy="true"
            aria-label="Loading conversation"
          >
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : conversationId && isConvError ? (
          <div className="max-w-xl mx-auto space-y-6 py-4">
            {convError instanceof ApiError && convError.status === 404 ? (
              <div className="text-center space-y-4">
                <h2 className="text-xl font-semibold text-foreground">Conversation not found</h2>
                <p className="text-muted-foreground text-lg leading-relaxed">
                  This chat may have been deleted or the link is out of date. You can still start a new
                  question.
                </p>
                <Button size="lg" className="rounded-full" asChild>
                  <Link href="/ask">Start a new question</Link>
                </Button>
                <div>
                  <Button variant="ghost" asChild>
                    <Link href="/history">Open history</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <QueryErrorPanel
                title="Could not load this chat"
                message={queryErrorMessage(convError)}
                onRetry={() => void refetchConversation()}
              />
            )}
          </div>
        ) : (
          <>
            {seedTopicTitle && !conversationId && (
              <div
                className="rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-base text-foreground"
                role="status"
              >
                Continuing from the guide: <span className="font-medium">{seedTopicTitle}</span>. Edit your
                message below, then send when ready.
              </div>
            )}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  "flex w-full",
                  msg.role === "user" ? "justify-end" : "justify-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-4",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-card border shadow-sm",
                  )}
                >
                  {msg.role === "user" && !!msg.attachments?.length && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {msg.attachments.map((a, i) =>
                        a.type === "image" && a.data ? (
                          <img
                            key={i}
                            src={`data:${a.mediaType};base64,${a.data}`}
                            alt=""
                            className="max-h-44 rounded-lg border border-primary-foreground/20 object-contain bg-primary-foreground/10"
                          />
                        ) : a.type === "image" ? (
                          <span
                            key={i}
                            className="text-sm opacity-80 rounded-lg border border-dashed border-primary-foreground/30 px-2 py-1"
                          >
                            Image unavailable
                          </span>
                        ) : (
                          <div
                            key={i}
                            className="flex items-center gap-2 rounded-lg border border-primary-foreground/20 bg-primary-foreground/10 px-3 py-2 text-sm"
                          >
                            <FileText className="w-5 h-5 shrink-0" />
                            <span className="truncate max-w-[200px]">
                              {a.fileName || a.extractedText || "PDF"}
                            </span>
                          </div>
                        ),
                      )}
                    </div>
                  )}
                  {msg.role === "user" ? (
                    msg.content.trim() ? (
                      <ChatMarkdown variant="user" className="text-lg leading-relaxed">
                        {msg.content}
                      </ChatMarkdown>
                    ) : null
                  ) : (
                    <AssistantContent
                      content={msg.content}
                      messageKey={`msg-${String(msg.id)}`}
                      className="text-lg leading-relaxed"
                    />
                  )}

                  {msg.role === "assistant" && (
                    <div className="mt-3 pt-3 border-t flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() => void copyAssistantAnswer(msg.content)}
                        aria-label="Copy answer"
                      >
                        <Copy className="w-4 h-4 mr-1.5" />
                        Copy
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() =>
                          printAssistantAnswer(
                            conversationData?.title ?? "TechTutor answer",
                            markdownToPlainText(msg.content),
                          )
                        }
                        aria-label="Print answer"
                      >
                        <Printer className="w-4 h-4 mr-1.5" />
                        Print
                      </Button>
                      {typeof msg.id === "number" && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm text-muted-foreground">Helpful?</span>
                          <Button
                            type="button"
                            variant={msg.userFeedback === 1 ? "default" : "outline"}
                            size="sm"
                            className="rounded-full"
                            onClick={() => sendFeedback(msg.id as number, 1)}
                            aria-label="Helpful"
                          >
                            <ThumbsUp className="w-4 h-4" />
                          </Button>
                          <Button
                            type="button"
                            variant={msg.userFeedback === -1 ? "destructive" : "outline"}
                            size="sm"
                            className="rounded-full"
                            onClick={() => sendFeedback(msg.id as number, -1)}
                            aria-label="Not helpful"
                          >
                            <ThumbsDown className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                      {ttsEnabled && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => playTTS(stripMarkdownForTts(msg.content), msg.id)}
                          className="text-primary hover:bg-primary/10 hover:text-primary rounded-full shrink-0 ml-auto"
                        >
                          {playingAudioId === msg.id ? (
                            <>
                              <Square className="w-4 h-4 mr-2" /> Stop
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-4 h-4 mr-2" /> Read aloud
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isStreaming && currentStreamMessage && (
              <div className="flex w-full justify-start">
                <div className="max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-4 bg-card border shadow-sm">
                  <div className="relative text-lg leading-relaxed">
                    <AssistantContent
                      content={currentStreamMessage}
                      images={streamImageList}
                      messageKey="streaming"
                      className="text-lg leading-relaxed"
                    />
                    <span className="inline-block w-2 h-5 ml-1 align-middle bg-primary animate-pulse motion-reduce:animate-none" />
                  </div>
                </div>
              </div>
            )}

            {isStreaming && !currentStreamMessage && (
              <div className="flex w-full justify-start">
                <div className="max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-4 bg-card border shadow-sm flex items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  <span className="text-muted-foreground">Thinking…</span>
                </div>
              </div>
            )}

            <div ref={bottomRef} className="h-4" />
          </>
        )}
      </div>

      <div className="p-4 bg-background border-t space-y-3">
        {!isOnline && (
          <p className="max-w-4xl mx-auto text-center text-muted-foreground text-base" role="status">
            You are offline. Reconnect to send messages.
          </p>
        )}
        <div className="max-w-4xl mx-auto">
          <ScamSafetyBanner text={input} />
        </div>
        {messages.some((m) => m.role === "assistant") &&
          !isStreaming &&
          !blockComposer && (
            <div className="max-w-4xl mx-auto space-y-2">
              <p className="text-sm text-muted-foreground">Need a different explanation?</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="rounded-full"
                  onClick={() => {
                    setInput("Please explain that more simply, with smaller steps.");
                    setFollowUpSuggestions([]);
                  }}
                >
                  Explain simpler
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="rounded-full"
                  onClick={() => {
                    setInput("Please give me a shorter list of steps.");
                    setFollowUpSuggestions([]);
                  }}
                >
                  Shorter steps
                </Button>
              </div>
            </div>
          )}
        {followUpSuggestions.length > 0 && !isStreaming && !blockComposer && (
          <div className="max-w-4xl mx-auto space-y-2">
            <p className="text-sm text-muted-foreground">Try asking:</p>
            <div className="flex flex-wrap gap-2">
              {followUpSuggestions.map((q, i) => (
                <Button
                  key={`${i}-${q.slice(0, 12)}`}
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="rounded-full text-left h-auto py-2 px-4 whitespace-normal max-w-full"
                  onClick={() => {
                    setInput(q);
                    setFollowUpSuggestions([]);
                  }}
                >
                  {q}
                </Button>
              ))}
            </div>
          </div>
        )}

        {(pendingFiles.length > 0 || pendingPdfs.length > 0) && (
          <div className="flex flex-wrap gap-2 max-w-4xl mx-auto">
            {pendingFiles.map((f, i) => (
              <div key={`img-${f.name}-${i}`} className="relative group">
                <img
                  src={pendingPreviewUrls[i] ?? ""}
                  alt=""
                  className="h-20 w-20 rounded-xl object-cover border shadow-sm"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute -top-2 -right-2 h-7 w-7 rounded-full opacity-90"
                  onClick={() => removePendingFile(i)}
                  aria-label="Remove image"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
            {pendingPdfs.map((f, i) => (
              <div
                key={`pdf-${f.name}-${i}`}
                className="relative flex items-center gap-2 h-20 px-3 rounded-xl border bg-muted/50"
              >
                <FileText className="w-8 h-8 text-primary shrink-0" />
                <span className="text-sm truncate max-w-[120px]">{f.name}</span>
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="h-7 w-7 rounded-full shrink-0"
                  onClick={() => removePendingPdf(i)}
                  aria-label="Remove PDF"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-end gap-3 max-w-4xl mx-auto">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf"
            multiple
            className="hidden"
            onChange={onFilesChosen}
          />
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="h-14 w-14 shrink-0 rounded-full"
            disabled={
              isStreaming ||
              blockComposer ||
              (pendingFiles.length >= MAX_IMAGES_PER_MESSAGE &&
                pendingPdfs.length >= MAX_PDF_PER_MESSAGE)
            }
            onClick={() => fileInputRef.current?.click()}
            aria-label="Add pictures or PDF"
          >
            <ImagePlus className="w-6 h-6" />
          </Button>
          <Button
            type="button"
            variant={isListening ? "destructive" : "secondary"}
            size="icon"
            className={cn("h-14 w-14 shrink-0 rounded-full", isListening && "animate-pulse")}
            onClick={toggleListening}
            disabled={blockComposer}
          >
            {isListening ? <Square className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </Button>

          <div className="flex-1 relative">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isListening
                  ? "Listening…"
                  : "Type your question (optional if you add photos or a PDF)…"
              }
              className="min-h-[56px] resize-none rounded-3xl py-4 px-5 text-lg shadow-sm focus-visible:ring-primary pr-14"
              rows={1}
              disabled={isStreaming || blockComposer}
            />
          </div>

          <Button
            onClick={handleSend}
            disabled={!canSend || isStreaming || isListening || blockComposer}
            size="icon"
            className="h-14 w-14 shrink-0 rounded-full"
          >
            {isStreaming ? <Loader2 className="w-6 h-6 animate-spin" /> : <Send className="w-6 h-6" />}
          </Button>
        </div>
      </div>
      <UsagePaywallDialog
        open={paywallOpen}
        onOpenChange={setPaywallOpen}
        message={paywallMessage}
      />
    </div>
  );
}
