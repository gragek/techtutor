import { markdownToPlainText } from "@/lib/local-persistence";

type ExportMessage = {
  role: string;
  content: string;
};

export function buildConversationExportText(title: string, messages: ExportMessage[]): string {
  const lines: string[] = [
    `TechTutor conversation: ${title}`,
    `Exported: ${new Date().toLocaleString()}`,
    "",
    "---",
    "",
  ];
  for (const m of messages) {
    const label = m.role === "user" ? "You" : "TechTutor";
    lines.push(`${label}:`, markdownToPlainText(m.content), "", "---", "");
  }
  return lines.join("\n").trim();
}

export function downloadConversationExport(title: string, messages: ExportMessage[]): void {
  const text = buildConversationExportText(title, messages);
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const safe = title.replace(/[^\w\s-]/g, "").trim().slice(0, 40) || "chat";
  a.href = url;
  a.download = `techtutor-${safe}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}
