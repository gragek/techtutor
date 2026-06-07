import { ChatMarkdown } from "@/components/chat-markdown";
import { StepChecklist } from "@/components/step-checklist";
import { parseNumberedSteps } from "@/lib/parse-numbered-steps";

const IMG_PLACEHOLDER_RE = /<!--IMG:(\d+)-->/g;
const MD_DATA_IMAGE_RE = /!\[([^\]]*)\]\(data:image\/[^)]+\)/g;

function splitContentIntoParts(
  content: string,
  images: { src: string; alt: string }[],
): { type: "text" | "image"; value: string; alt?: string }[] {
  const combinedRe = /(?:<!--IMG:(\d+)-->|!\[([^\]]*)\]\((data:image\/[^)]+)\))/g;
  const parts: { type: "text" | "image"; value: string; alt?: string }[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = combinedRe.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: "text", value: content.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined) {
      const imgIdx = parseInt(match[1], 10);
      if (images[imgIdx]) {
        parts.push({ type: "image", value: images[imgIdx].src, alt: images[imgIdx].alt });
      }
    } else if (match[3]) {
      parts.push({ type: "image", value: match[3], alt: match[2] || "Generated image" });
    }
    lastIndex = combinedRe.lastIndex;
  }
  if (lastIndex < content.length) {
    parts.push({ type: "text", value: content.slice(lastIndex) });
  }
  return parts;
}

function TextWithSteps({
  text,
  messageKey,
  className,
}: {
  text: string;
  messageKey: string;
  className?: string;
}) {
  const parsed = parseNumberedSteps(text);
  if (!parsed) {
    return (
      <ChatMarkdown className={className} variant="default">
        {text}
      </ChatMarkdown>
    );
  }

  return (
    <>
      {parsed.preamble ? (
        <ChatMarkdown className={className} variant="default">
          {parsed.preamble}
        </ChatMarkdown>
      ) : null}
      <StepChecklist steps={parsed.steps} storageKey={messageKey} />
      {parsed.epilogue ? (
        <ChatMarkdown className={className} variant="default">
          {parsed.epilogue}
        </ChatMarkdown>
      ) : null}
    </>
  );
}

type AssistantContentProps = {
  content: string;
  images?: { src: string; alt: string }[];
  messageKey: string;
  className?: string;
};

export function AssistantContent({
  content,
  images = [],
  messageKey,
  className,
}: AssistantContentProps) {
  const parts = splitContentIntoParts(content, images);

  if (parts.length === 0 || (parts.length === 1 && parts[0].type === "text")) {
    return <TextWithSteps text={content} messageKey={messageKey} className={className} />;
  }

  return (
    <>
      {parts.map((part, i) =>
        part.type === "image" ? (
          <img
            key={i}
            src={part.value}
            alt={part.alt ?? "Generated image"}
            className="max-w-full rounded-lg border shadow-sm h-auto my-3"
            loading="lazy"
            decoding="async"
          />
        ) : part.value.trim() ? (
          <TextWithSteps
            key={i}
            text={part.value}
            messageKey={`${messageKey}-part-${i}`}
            className={className}
          />
        ) : null,
      )}
    </>
  );
}
