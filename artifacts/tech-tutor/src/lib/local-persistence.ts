/** Client-only persistence for drafts, resume cards, and Ask handoffs. */

const DRAFT_PREFIX = "techtutor-draft-";
const ASK_SEED_KEY = "techtutor-ask-seed";
const LAST_FAQ_KEY = "techtutor-last-faq";

export type AskSeed = {
  message: string;
  topicId?: number;
  topicTitle?: string;
};

export type LastFaqView = {
  id: number;
  title: string;
  category?: string;
  viewedAt: string;
};

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function draftStorageKey(conversationId: number | null): string {
  return conversationId == null ? `${DRAFT_PREFIX}new` : `${DRAFT_PREFIX}${conversationId}`;
}

export function readDraft(conversationId: number | null): string {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(draftStorageKey(conversationId)) ?? "";
  } catch {
    return "";
  }
}

export function writeDraft(conversationId: number | null, text: string): void {
  if (typeof window === "undefined") return;
  const key = draftStorageKey(conversationId);
  try {
    if (!text.trim()) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, text);
    }
  } catch {
    /* ignore quota */
  }
}

export function clearDraft(conversationId: number | null): void {
  writeDraft(conversationId, "");
}

export function readAskSeed(): AskSeed | null {
  if (typeof window === "undefined") return null;
  try {
    const seed = safeParse<AskSeed>(sessionStorage.getItem(ASK_SEED_KEY));
    return seed?.message?.trim() ? seed : null;
  } catch {
    return null;
  }
}

export function writeAskSeed(seed: AskSeed): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(ASK_SEED_KEY, JSON.stringify(seed));
  } catch {
    /* ignore */
  }
}

export function consumeAskSeed(): AskSeed | null {
  const seed = readAskSeed();
  if (typeof window !== "undefined") {
    try {
      sessionStorage.removeItem(ASK_SEED_KEY);
    } catch {
      /* ignore */
    }
  }
  return seed;
}

export function saveLastFaqView(view: Omit<LastFaqView, "viewedAt">): void {
  if (typeof window === "undefined") return;
  try {
    const payload: LastFaqView = { ...view, viewedAt: new Date().toISOString() };
    localStorage.setItem(LAST_FAQ_KEY, JSON.stringify(payload));
  } catch {
    /* ignore */
  }
}

export function readLastFaqView(): LastFaqView | null {
  if (typeof window === "undefined") return null;
  const v = safeParse<LastFaqView>(localStorage.getItem(LAST_FAQ_KEY));
  if (!v?.id || !v.title) return null;
  return v;
}

/** Plain text from assistant markdown for copy / print. */
export function markdownToPlainText(md: string): string {
  return md
    .replace(/<!--IMG:\d+-->/g, "")
    .replace(/!\[[^\]]*]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~`]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function printAssistantAnswer(title: string, plainBody: string): void {
  const w = window.open("", "_blank", "noopener,noreferrer,width=720,height=900");
  if (!w) return;
  const escapedTitle = title.replace(/</g, "&lt;");
  const bodyHtml = plainBody
    .split("\n")
    .map((line) => `<p>${line.replace(/</g, "&lt;") || "&nbsp;"}</p>`)
    .join("");
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapedTitle}</title>
<style>
body{font-family:Georgia,serif;font-size:18px;line-height:1.6;padding:2rem;max-width:40rem;margin:0 auto;color:#111}
h1{font-size:1.5rem;margin-bottom:1rem}
@media print{body{padding:0}}
</style></head><body><h1>${escapedTitle}</h1>${bodyHtml}</body></html>`);
  w.document.close();
  w.focus();
  w.print();
}
