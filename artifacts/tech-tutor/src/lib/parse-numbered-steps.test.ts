import { describe, expect, it } from "vitest";
import { parseNumberedSteps } from "./parse-numbered-steps";

describe("parseNumberedSteps", () => {
  it("returns null for fewer than two steps", () => {
    expect(parseNumberedSteps("1. Only one step")).toBeNull();
  });

  it("parses a run of numbered lines", () => {
    const result = parseNumberedSteps(
      "Here is how:\n\n1. Open Settings\n2. Tap Wi-Fi\n3. Choose your network\n\nGood luck!",
    );
    expect(result?.steps).toEqual([
      "Open Settings",
      "Tap Wi-Fi",
      "Choose your network",
    ]);
    expect(result?.preamble).toContain("Here is how");
    expect(result?.epilogue).toContain("Good luck");
  });
});
