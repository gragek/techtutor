import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "techtutor-cookie-consent";

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) !== "accepted") {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const accept = () => {
    try {
      localStorage.setItem(STORAGE_KEY, "accepted");
    } catch {
      /* ignore */
    }
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Cookie notice"
      className="fixed bottom-20 md:bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-50 rounded-xl border bg-card shadow-lg p-4 space-y-3"
    >
      <p className="text-base leading-relaxed text-muted-foreground">
        We use essential cookies to keep you signed in and remember your preferences. See our{" "}
        <Link href="/privacy" className="text-primary underline font-medium">
          Privacy
        </Link>{" "}
        page for details.
      </p>
      <Button type="button" className="w-full rounded-xl" onClick={accept}>
        Got it
      </Button>
    </div>
  );
}
