import { useState, useRef, useEffect } from "react";
import { Pencil, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type ConversationTitleEditorProps = {
  title: string;
  onSave: (title: string) => Promise<void>;
  className?: string;
  inputClassName?: string;
};

export function ConversationTitleEditor({
  title,
  onSave,
  className,
  inputClassName,
}: ConversationTitleEditorProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editing) setDraft(title);
  }, [title, editing]);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const cancel = () => {
    setDraft(title);
    setEditing(false);
  };

  const save = async () => {
    const next = draft.trim();
    if (!next || next === title) {
      cancel();
      return;
    }
    setSaving(true);
    try {
      await onSave(next);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <div className={cn("flex items-center gap-2 min-w-0", className)}>
        <Input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void save();
            if (e.key === "Escape") cancel();
          }}
          disabled={saving}
          maxLength={200}
          className={cn("text-lg rounded-xl", inputClassName)}
          aria-label="Conversation title"
        />
        <Button type="button" size="icon" variant="ghost" onClick={() => void save()} disabled={saving} aria-label="Save title">
          <Check className="w-5 h-5" />
        </Button>
        <Button type="button" size="icon" variant="ghost" onClick={cancel} disabled={saving} aria-label="Cancel rename">
          <X className="w-5 h-5" />
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-2 min-w-0 group", className)}>
      <span className="truncate font-medium">{title}</span>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="shrink-0 opacity-70 sm:opacity-0 sm:group-hover:opacity-100"
        onClick={() => setEditing(true)}
        aria-label="Rename conversation"
      >
        <Pencil className="w-4 h-4" />
      </Button>
    </div>
  );
}
