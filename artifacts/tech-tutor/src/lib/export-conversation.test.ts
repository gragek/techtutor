import { describe, it, expect } from "vitest";
import { buildConversationExportText } from "./export-conversation";

describe("buildConversationExportText", () => {
  it("includes title and roles", () => {
    const text = buildConversationExportText("My chat", [
      { role: "user", content: "Hello" },
      { role: "assistant", content: "Hi there" },
    ]);
    expect(text).toContain("TechTutor conversation: My chat");
    expect(text).toContain("You:");
    expect(text).toContain("Hello");
    expect(text).toContain("TechTutor:");
    expect(text).toContain("Hi there");
  });
});
