import Constants from "expo-constants";
import { fetch as expoFetch } from "expo/fetch";

import type { OpenaiImagePart } from "@workspace/api-client-react";

/** API server port assumed in development when EXPO_PUBLIC_API_URL is unset. */
const DEV_API_PORT = 4201;

/**
 * Base URL (origin, no trailing slash) of the shared API server. Expo bundles
 * run outside the web app's dev proxy, so they need an absolute URL.
 *
 * - EXPO_PUBLIC_API_URL (e.g. https://api.example.com or http://192.168.1.20:4201)
 *   is inlined at bundle time and always wins.
 * - In development without it, the API is assumed to run on the same machine as
 *   the Metro bundler, on port 4201.
 */
export function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured && configured.trim()) {
    return configured.trim().replace(/\/+$/, "");
  }
  if (__DEV__) {
    const metroHost = Constants.expoConfig?.hostUri?.split(":")[0];
    const webHost =
      typeof window !== "undefined" && window.location?.hostname
        ? window.location.hostname
        : undefined;
    return `http://${metroHost || webHost || "localhost"}:${DEV_API_PORT}`;
  }
  return "";
}

export type AnswerMode = "quick" | "detailed";

/** A message as held in the chat UI (local + server-loaded). */
export interface ChatMessage {
  id: string;
  serverId?: number;
  role: "user" | "assistant";
  content: string;
  images?: string[];
  userFeedback?: number | null;
}

export interface SendMessagePayload {
  content: string;
  images?: OpenaiImagePart[];
  answerMode?: AnswerMode;
  suggestFollowUps?: boolean;
}

export interface StreamHandlers {
  onText?: (chunk: string) => void;
  onImage?: (image: string, alt?: string) => void;
  onDone?: (followUps: string[]) => void;
}

/**
 * POSTs a message to a conversation and consumes the Server-Sent Events stream.
 * Events: { content }, { image, imageAlt }, { done }, { followUps }.
 */
export async function streamAssistantReply(
  conversationId: number,
  payload: SendMessagePayload,
  handlers: StreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  const res = await expoFetch(
    `${getApiBaseUrl()}/api/openai/conversations/${conversationId}/messages`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      // The API authenticates via an anonymous/session cookie and enforces
      // conversation ownership, so the cookie set during conversation
      // creation must travel with this request too.
      credentials: "include",
      body: JSON.stringify(payload),
      signal,
    },
  );

  if (!res.ok) {
    if (res.status === 402) {
      let message = "You've reached today's free limit. Upgrade to TechTutor Plus for unlimited help.";
      try {
        const body = (await res.json()) as { error?: string };
        if (body.error?.trim()) message = body.error.trim();
      } catch {
        /* ignore */
      }
      const err = new Error(message);
      (err as Error & { status?: number; code?: string }).status = 402;
      (err as Error & { code?: string }).code = "usage_limit_exceeded";
      throw err;
    }
    throw new Error(`Request failed (${res.status})`);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    throw new Error("No response stream available");
  }

  const decoder = new TextDecoder();
  let buffer = "";

  const handleLine = (line: string) => {
    const trimmed = line.trimEnd();
    if (!trimmed.startsWith("data:")) return;
    const data = trimmed.slice(5).trimStart();
    if (!data || data === "[DONE]") return;

    try {
      const parsed = JSON.parse(data) as {
        content?: string;
        image?: string;
        imageAlt?: string;
        done?: boolean;
        followUps?: string[];
      };
      if (typeof parsed.content === "string" && parsed.content) {
        handlers.onText?.(parsed.content);
      }
      if (typeof parsed.image === "string" && parsed.image) {
        handlers.onImage?.(parsed.image, parsed.imageAlt);
      }
      if (parsed.done) {
        handlers.onDone?.([]);
      }
      if (Array.isArray(parsed.followUps) && parsed.followUps.length > 0) {
        handlers.onDone?.(parsed.followUps);
      }
    } catch {
      // Ignore malformed SSE lines.
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) handleLine(line);
  }

  // Flush any trailing event that wasn't terminated by a newline.
  buffer += decoder.decode();
  if (buffer) handleLine(buffer);
}

let idCounter = 0;
export function generateId(prefix = "id"): string {
  idCounter += 1;
  return `${prefix}-${Date.now()}-${idCounter}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();

  if (sameDay) {
    return date.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  }
  if (isYesterday) return "Yesterday";

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year:
      date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}
