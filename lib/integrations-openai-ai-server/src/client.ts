import OpenAI from "openai";
import { getOpenAIClientOptions } from "./openai-config";

let instance: OpenAI | undefined;

/** Returns the shared server-side OpenAI client, creating it on first use. */
export function getOpenAI(): OpenAI {
  instance ??= new OpenAI(getOpenAIClientOptions());
  return instance;
}

/**
 * Shared OpenAI client. It is created lazily on first property access, so the
 * API server can start (and serve non-AI routes) without OPENAI_API_KEY; AI
 * calls then fail with a clear OpenAIKeyMissingError instead.
 */
export const openai: OpenAI = new Proxy({} as OpenAI, {
  get(_target, prop) {
    const client = getOpenAI();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
