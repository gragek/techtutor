import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem("techtutor-install-dismissed") === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!deferred || dismissed) return null;

  return (
    <div className="mx-4 md:mx-0 mb-2 rounded-xl border border-primary/30 bg-primary/5 p-4 flex flex-wrap items-center gap-3 justify-between">
      <p className="text-base text-foreground flex-1 min-w-[200px]">
        Install TechTutor on your home screen for quicker access.
      </p>
      <div className="flex gap-2 shrink-0">
        <Button
          type="button"
          size="sm"
          className="rounded-full"
          onClick={() => {
            void deferred.prompt();
            setDeferred(null);
          }}
        >
          <Download className="w-4 h-4 mr-1" />
          Install
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="Dismiss install prompt"
          onClick={() => {
            setDismissed(true);
            try {
              localStorage.setItem("techtutor-install-dismissed", "1");
            } catch {
              /* ignore */
            }
          }}
        >
          <X className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
}
