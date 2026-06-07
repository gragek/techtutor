import { ApiError } from "@workspace/api-client-react";

export function friendlyHttpErrorMessage(
  err: unknown,
  fallback = "We could not complete that request. Check your connection and try again.",
): string {
  if (err instanceof ApiError) {
    if (err.status === 429) {
      return "You have sent several messages in a short time. Please wait about a minute, then try again.";
    }
    if (err.status >= 500) {
      return "Our assistant is temporarily unavailable. Please try again in a few minutes.";
    }
    if (err.message.trim()) return err.message.trim();
  }
  if (err instanceof Error && err.message.trim()) return err.message.trim();
  if (typeof err === "string" && err.trim()) return err.trim();
  return fallback;
}

export function friendlyRateLimitToastDescription(): string {
  return "Please wait about a minute before sending more messages or clearing history again.";
}
