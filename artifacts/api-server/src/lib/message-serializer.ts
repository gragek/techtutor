import type { Message, MessageAttachment } from "@workspace/db";

function mapAttachmentForClient(a: MessageAttachment): Record<string, unknown> {
  if (a.type === "image") {
    return { type: "image", mediaType: a.mediaType, data: a.data };
  }
  const preview =
    a.extractedText.length > 400
      ? `${a.extractedText.slice(0, 400)}…`
      : a.extractedText;
  return {
    type: "pdf",
    mediaType: a.mediaType,
    extractedText: preview,
  };
}

/** Drops PDF binary from API responses; shortens extracted text preview. */
export function messageForClient(row: Message) {
  return {
    ...row,
    attachments: row.attachments?.map(mapAttachmentForClient) ?? null,
  };
}
