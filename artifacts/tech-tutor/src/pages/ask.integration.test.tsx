import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import Ask from "./ask";

function renderAskAt(path: string) {
  const { hook } = memoryLocation({ path });
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <TooltipProvider>
        <Router hook={hook}>
          <Toaster />
          <Ask />
        </Router>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

function requestPath(input: RequestInfo | URL): string {
  const raw = typeof input === "string" ? input : input instanceof URL ? input.href : (input as Request).url;
  return new URL(raw, "http://localhost").pathname;
}

describe("Ask (integration)", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const pathname = requestPath(input);
        const method = (init?.method ?? "GET").toUpperCase();
        if (method === "GET" && pathname === "/api/openai/conversations/999999") {
          return new Response(JSON.stringify({ error: "Conversation not found" }), {
            status: 404,
            headers: { "content-type": "application/json" },
          });
        }
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows conversation not found when GET returns 404", async () => {
    renderAskAt("/ask/999999");
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Conversation not found/i })).toBeInTheDocument();
    });
    expect(screen.getByRole("link", { name: /Start a new question/i })).toBeInTheDocument();
  });
});
