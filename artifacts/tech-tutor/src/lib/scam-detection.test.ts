import { describe, expect, it } from "vitest";
import { detectScamConcern } from "./scam-detection";

describe("detectScamConcern", () => {
  it("flags gift card mentions", () => {
    expect(detectScamConcern("They told me to buy a gift card")).toBe(true);
  });

  it("ignores benign short text", () => {
    expect(detectScamConcern("wifi help")).toBe(false);
  });
});
