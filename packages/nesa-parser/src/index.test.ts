import { describe, expect, test } from "vitest";
import { extractNesaPackets, parseNesaPacket, validateNesaPacket } from "./index.js";

describe("parseNesaPacket", () => {
  test("parses a standard packet", () => {
    const packet = parseNesaPacket("[O-PM] ACT @E-BACKEND #DEPLOY &API_V2 !8");

    expect(packet.senderCallsign).toBe("[O-PM]");
    expect(packet.intent).toBe("ACT");
    expect(packet.targetCallsign).toBe("@E-BACKEND");
    expect(packet.actions).toEqual(["DEPLOY"]);
    expect(packet.contextRefs).toEqual(["&API_V2"]);
    expect(packet.priority).toBe(8);
  });

  test("parses broadcasts and default priority", () => {
    const packet = parseNesaPacket("[K-CEO] BRD @ALL #HALT");

    expect(packet.targetCallsign).toBe("@ALL");
    expect(packet.priority).toBe(5);
  });

  test("parses multiple actions and context refs", () => {
    const packet = parseNesaPacket("[O-PM] ACT @E-BACKEND #REVIEW #DEPLOY &API_SPEC_V3 &TKT_089 !8");

    expect(packet.actions).toEqual(["REVIEW", "DEPLOY"]);
    expect(packet.contextRefs).toEqual(["&API_SPEC_V3", "&TKT_089"]);
  });

  test("rejects invalid packets", () => {
    expect(() => parseNesaPacket("hello world")).toThrow("Invalid N.E.S.A. packet");
    expect(() => parseNesaPacket("[O-PM] ACT E-BACKEND #DEPLOY")).toThrow("Invalid N.E.S.A. packet");
  });
});

describe("validateNesaPacket", () => {
  const agents = [
    { callsign: "[O-PM]", tier: "O" as const, status: "IDLE" as const, tokenBudget: 1000, tokenUsed: 700, tokenReserved: 0 },
    { callsign: "[E-BACKEND]", tier: "E" as const, status: "IDLE" as const }
  ];

  test("allows known sender and target", () => {
    const packet = parseNesaPacket("[O-PM] ACT @E-BACKEND #ASSIGN &TKT_001 !5");
    const result = validateNesaPacket(packet, { knownAgents: agents, knownContextRefs: ["&TKT_001"], estimatedTokens: 50 });

    expect(result.allowed).toBe(true);
    expect(result.errors).toEqual([]);
  });

  test("warns near budget threshold", () => {
    const packet = parseNesaPacket("[O-PM] ACT @E-BACKEND #ASSIGN &TKT_001 !5");
    const result = validateNesaPacket(packet, { knownAgents: agents, knownContextRefs: ["&TKT_001"], estimatedTokens: 150 });

    expect(result.allowed).toBe(true);
    expect(result.warnings.map((warning) => warning.code)).toContain("BUDGET_WARNING");
  });

  test("blocks disallowed intent by tier", () => {
    const packet = parseNesaPacket("[E-BACKEND] ACT @O-PM #DEPLOY !8");
    const result = validateNesaPacket(packet, { knownAgents: agents });

    expect(result.allowed).toBe(false);
    expect(result.errors.map((error) => error.code)).toContain("INTENT_NOT_ALLOWED");
  });
});

describe("extractNesaPackets", () => {
  test("extracts packet-looking lines from text", () => {
    expect(extractNesaPackets("done\n[E-BACKEND] RPT @O-PM #REVIEW &TKT_001 !5\nbye")).toEqual([
      "[E-BACKEND] RPT @O-PM #REVIEW &TKT_001 !5"
    ]);
  });
});
