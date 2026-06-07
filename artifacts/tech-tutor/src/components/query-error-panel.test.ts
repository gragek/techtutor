import { describe, it, expect } from "vitest";
import { queryErrorMessage } from "./query-error-panel";

describe("queryErrorMessage", () => {
  it("uses Error.message when present", () => {
    expect(queryErrorMessage(new Error("  network failed  "))).toBe("network failed");
  });

  it("uses non-empty strings", () => {
    expect(queryErrorMessage("  offline  ")).toBe("offline");
  });

  it("falls back for unknown values", () => {
    expect(queryErrorMessage(null)).toMatch(/connection/i);
  });
});
