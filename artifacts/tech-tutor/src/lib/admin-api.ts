const ADMIN_TOKEN_KEY = "tech-tutor-faq-admin-token";

export function readFaqAdminToken(): string {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
}

export function writeFaqAdminToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    const t = token.trim();
    if (!t) localStorage.removeItem(ADMIN_TOKEN_KEY);
    else localStorage.setItem(ADMIN_TOKEN_KEY, t);
  } catch {
    /* ignore */
  }
}

import type { AnalyticsSummary } from "@workspace/api-client-react";

export async function adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = readFaqAdminToken();
  if (!token) throw new Error("FAQ admin token is not set in Settings.");
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const headers = new Headers(init.headers);
  headers.set("X-Admin-Token", token);
  if (init.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  return fetch(`${base}/api${path}`, {
    ...init,
    headers,
    credentials: "include",
  });
}

export async function fetchAnalyticsSummary(): Promise<AnalyticsSummary> {
  const res = await adminFetch("/analytics/summary");
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? `Could not load analytics (${res.status})`);
  }
  return res.json() as Promise<AnalyticsSummary>;
}
