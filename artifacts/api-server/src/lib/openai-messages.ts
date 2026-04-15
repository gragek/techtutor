import type { Message, MessageAttachment } from "@workspace/db";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

function stripBase64Images(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\(data:image\/[^)]+\)/g, "[generated image]")
    .replace(/<!--IMG:\d+-->/g, "");
}

export function dbRowToChatParam(row: Message): ChatCompletionMessageParam {
  if (row.role === "assistant") {
    return { role: "assistant", content: stripBase64Images(row.content) };
  }

  const atts = row.attachments ?? [];
  const imgs = atts.filter((a): a is Extract<MessageAttachment, { type: "image" }> => a.type === "image");
  const pdfs = atts.filter((a): a is Extract<MessageAttachment, { type: "pdf" }> => a.type === "pdf");

  let text =
    row.content.trim() ||
    (imgs.length ? "The user shared one or more photos. Describe what you see and help them accordingly." : "") ||
    (pdfs.length ? "The user shared a PDF document. Use the extracted text below to help." : "");

  if (pdfs.length > 0) {
    const excerpts = pdfs
      .map((p) => p.extractedText.slice(0, 12_000))
      .join("\n\n--- Next PDF page excerpt ---\n\n");
    text = `${text}\n\n[Extracted PDF text for the tutor]\n${excerpts}`;
  }

  if (imgs.length > 0) {
    return {
      role: "user",
      content: [
        { type: "text", text },
        ...imgs.map((a) => ({
          type: "image_url" as const,
          image_url: { url: `data:${a.mediaType};base64,${a.data}` },
        })),
      ],
    };
  }

  return { role: "user", content: text };
}
