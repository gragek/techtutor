import { describe, it, expect } from "vitest";
import { isPopularTopicTitle } from "./popular-topics";

describe("isPopularTopicTitle", () => {
  it("matches common starter topics", () => {
    expect(isPopularTopicTitle("Connect to Wi-Fi at home")).toBe(true);
    expect(isPopularTopicTitle("Set up email on your phone")).toBe(true);
    expect(isPopularTopicTitle("Random topic")).toBe(false);
  });
});
