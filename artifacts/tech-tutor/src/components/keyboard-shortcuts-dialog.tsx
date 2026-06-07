import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}

export function KeyboardShortcutsDialog() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "?" && !isTypingTarget(e.target)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl font-serif">Keyboard shortcuts</DialogTitle>
          <DialogDescription className="text-base">
            Quick ways to move around TechTutor.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-3 text-lg">
          <li>
            <kbd className="px-2 py-1 rounded border bg-muted font-mono text-sm">/</kbd>{" "}
            Open search
          </li>
          <li>
            <kbd className="px-2 py-1 rounded border bg-muted font-mono text-sm">?</kbd>{" "}
            Show this help
          </li>
          <li>
            <kbd className="px-2 py-1 rounded border bg-muted font-mono text-sm">Ctrl</kbd>+
            <kbd className="px-2 py-1 rounded border bg-muted font-mono text-sm">K</kbd> Open
            search
          </li>
        </ul>
      </DialogContent>
    </Dialog>
  );
}
