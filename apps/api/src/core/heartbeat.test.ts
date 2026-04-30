import { describe, expect, test } from "vitest";
import { orderPendingLogs } from "./heartbeat.js";

describe("orderPendingLogs", () => {
  test("sorts by priority desc then createdAt asc", () => {
    const now = new Date("2026-04-30T00:00:00Z");
    const later = new Date("2026-04-30T00:01:00Z");
    const ordered = orderPendingLogs([
      { id: "low", priority: 1, createdAt: now },
      { id: "high-later", priority: 8, createdAt: later },
      { id: "high-first", priority: 8, createdAt: now }
    ]);

    expect(ordered.map((item) => item.id)).toEqual(["high-first", "high-later", "low"]);
  });
});
