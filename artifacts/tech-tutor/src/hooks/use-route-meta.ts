import { useEffect } from "react";
import { useLocation } from "wouter";

const ROUTE_TITLES: Record<string, string> = {
  "/": "Home",
  "/ask": "Ask for Help",
  "/faq": "Topics",
  "/history": "History",
  "/settings": "Settings",
  "/privacy": "Privacy",
  "/safety": "Safety & How It Works",
  "/terms": "Terms of use",
  "/help/local": "Local help",
  "/admin/guides": "Manage guides",
};

function titleForPath(path: string): string {
  if (path.startsWith("/ask/")) return "Conversation";
  if (path.startsWith("/faq/")) return "Guide";
  if (path.startsWith("/share/")) return "Shared conversation";
  return ROUTE_TITLES[path] ?? "TechTutor";
}

export function useRouteMeta(explicitTitle?: string) {
  const [location] = useLocation();
  const pageTitle = explicitTitle ?? titleForPath(location);

  useEffect(() => {
    document.title = `${pageTitle} — TechTutor`;
    const main = document.getElementById("main-content");
    const heading = main?.querySelector<HTMLElement>("h1");
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
  }, [pageTitle, location]);

  return pageTitle;
}
