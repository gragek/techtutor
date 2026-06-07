import { recordSearchEvent } from "@workspace/api-client-react";

export function recordSearch(query: string, resultCount: number, source = "global"): void {
  const q = query.trim();
  if (q.length < 2) return;
  void recordSearchEvent({ query: q, resultCount, source: source.slice(0, 32) }).catch(() => {
    /* anonymous telemetry — ignore failures */
  });
}
