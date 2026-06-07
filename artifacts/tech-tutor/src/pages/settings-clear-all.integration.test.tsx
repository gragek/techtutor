import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import Settings from "./settings";

function renderSettings() {
  const { hook } = memoryLocation({ path: "/settings" });
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <TooltipProvider>
        <Router hook={hook}>
          <Toaster />
          <Settings />
        </Router>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

function requestPath(input: RequestInfo | URL): string {
  const raw = typeof input === "string" ? input : input instanceof URL ? input.href : (input as Request).url;
  return new URL(raw, "http://localhost").pathname;
}

describe("Settings clear all (integration)", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const pathname = requestPath(input);
        const method = (init?.method ?? "GET").toUpperCase();
        if (method === "GET" && pathname === "/api/openai/conversations") {
          return new Response(
            JSON.stringify([
              {
                id: 7,
                title: "Integration chat",
                createdAt: new Date().toISOString(),
                summary: null,
              },
            ]),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        }
        if (method === "DELETE" && pathname === "/api/openai/conversations") {
          return new Response(null, { status: 204 });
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

  it("calls bulk DELETE when confirming clear history", async () => {
    renderSettings();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Clear All Conversation History/i })).toBeEnabled();
    });
    fireEvent.click(screen.getByRole("button", { name: /Clear All Conversation History/i }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Are you completely sure/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Yes, clear everything/i }));
    await waitFor(() => {
      expect(screen.getByText("History cleared")).toBeInTheDocument();
    });
    const fetchMock = vi.mocked(fetch);
    const deleteCalls = fetchMock.mock.calls.filter(
      ([url, init]) =>
        (init as RequestInit | undefined)?.method === "DELETE" &&
        requestPath(url as RequestInfo) === "/api/openai/conversations",
    );
    expect(deleteCalls.length).toBeGreaterThanOrEqual(1);
  });
});
