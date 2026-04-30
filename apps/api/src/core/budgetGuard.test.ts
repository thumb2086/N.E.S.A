import { describe, expect, test } from "vitest";
import { assessBudget } from "./budgetGuard.js";

describe("assessBudget", () => {
  test("allows reservation within available budget", () => {
    expect(
      assessBudget(
        { id: "a1", callsign: "[E-BACKEND]", status: "IDLE", tokenBudget: 1000, tokenUsed: 100, tokenReserved: 100 },
        200
      )
    ).toMatchObject({ allowed: true, shouldBankrupt: false });
  });

  test("warns when crossing 80 percent utilization", () => {
    expect(
      assessBudget(
        { id: "a1", callsign: "[E-BACKEND]", status: "IDLE", tokenBudget: 1000, tokenUsed: 760, tokenReserved: 0 },
        60
      ).shouldWarn
    ).toBe(true);
  });

  test("blocks bankrupt and halted agents", () => {
    expect(
      assessBudget(
        { id: "a1", callsign: "[E-BACKEND]", status: "BANKRUPT", tokenBudget: 1000, tokenUsed: 1000, tokenReserved: 0 },
        1
      )
    ).toMatchObject({ allowed: false, reason: "BANKRUPT: Agent has exceeded budget" });

    expect(
      assessBudget(
        { id: "a1", callsign: "[E-BACKEND]", status: "HALTED", tokenBudget: 1000, tokenUsed: 0, tokenReserved: 0 },
        1
      )
    ).toMatchObject({ allowed: false, reason: "HALTED: Agent requires CACHE_CLEAR" });
  });

  test("triggers bankruptcy when reservation exceeds available budget", () => {
    expect(
      assessBudget(
        { id: "a1", callsign: "[E-BACKEND]", status: "IDLE", tokenBudget: 1000, tokenUsed: 900, tokenReserved: 50 },
        100
      )
    ).toMatchObject({ allowed: false, shouldBankrupt: true });
  });
});
