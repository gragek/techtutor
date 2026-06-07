import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { TooltipProvider } from "@/components/ui/tooltip";
import ShareView from "./share-view";

function renderShare(token: string) {
  const { hook } = memoryLocation({ path: `/share/${token}` });
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <TooltipProvider>
        <Router hook={hook}>
          <ShareView />
        </Router>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

describe("ShareView (integration)", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const raw =
          typeof input === "string"
            ? input
            : input instanceof URL
              ? input.href
              : (input as Request).url;
        const pathname = new URL(raw, "http://localhost").pathname;
        if (pathname === "/api/share/abc123") {
          return new Response(
            JSON.stringify({
              title: "Shared chat",
              createdAt: "2026-01-01T00:00:00.000Z",
              messages: [
                { id: 1, role: "user", content: "Hi", attachments: null, userFeedback: null },
                {
                  id: 2,
                  role: "assistant",
                  content: "Hello!",
                  attachments: null,
                  userFeedback: null,
                },
              ],
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        }
        return new Response(JSON.stringify({ error: "Not found" }), {
          status: 404,
          headers: { "content-type": "application/json" },
        });
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders shared conversation title and messages", async () => {
    renderShare("abc123");
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Shared chat" })).toBeInTheDocument();
    });
    expect(screen.getByText("Hi")).toBeInTheDocument();
    expect(screen.getByText("Hello!")).toBeInTheDocument();
  });
});
