import { describe, expect, test } from "vitest";
import { buildEntropyInstruction, nextEntropyState } from "./entropyManager.js";

describe("entropyManager", () => {
  test("adds caution instruction above 50", () => {
    expect(buildEntropyInstruction(60)).toContain("深思熟慮");
  });

  test("halts above 80", () => {
    expect(nextEntropyState(75, 10, "WORKING")).toMatchObject({
      entropy: 85,
      status: "HALTED"
    });
  });

  test("caps entropy at 100", () => {
    expect(nextEntropyState(95, 20, "IDLE").entropy).toBe(100);
  });
});
