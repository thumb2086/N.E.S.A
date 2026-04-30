import type { AgentStatus, NesaIntent, NesaPacket, Tier, ValidationResult } from "@nesa/shared";

const INTENTS = new Set<NesaIntent>(["ACT", "QRY", "RPT", "ERR", "SYN", "BRD"]);
const CALLSIGN_PATTERN = "(?:[KOEV]-[A-Z0-9-]+|SYSTEM)";
const TARGET_PATTERN = "(?:[KOEV]-[A-Z0-9-]+|[KOEV]-\\*|ALL|SYSTEM)";
const PACKET_REGEX = new RegExp(`^\\[(${CALLSIGN_PATTERN})\\]\\s+(ACT|QRY|RPT|ERR|SYN|BRD)\\s+@(${TARGET_PATTERN})(.*)$`);

const INTENT_TIERS: Record<NesaIntent, Set<Tier>> = {
  ACT: new Set(["K", "O"]),
  QRY: new Set(["K", "O", "E", "V"]),
  RPT: new Set(["E", "V"]),
  ERR: new Set(["K", "O", "E", "V"]),
  SYN: new Set(["O", "E"]),
  BRD: new Set(["K", "V"])
};

export class NesaParseError extends Error {
  constructor(raw: string) {
    super(`Invalid N.E.S.A. packet: ${raw}`);
    this.name = "NesaParseError";
  }
}

export interface KnownAgent {
  callsign: string;
  tier: Tier;
  status: AgentStatus;
  tokenBudget?: number;
  tokenUsed?: number;
  tokenReserved?: number;
}

export interface ValidatePacketContext {
  knownAgents?: KnownAgent[];
  knownContextRefs?: string[];
  estimatedTokens?: number;
  maxPacketLength?: number;
}

export function parseNesaPacket(raw: string): NesaPacket {
  const trimmed = raw.trim();
  const match = trimmed.match(PACKET_REGEX);
  if (!match) {
    throw new NesaParseError(raw);
  }

  const [, sender, intent, target, remainder = ""] = match;
  if (!sender || !intent || !target || !INTENTS.has(intent as NesaIntent)) {
    throw new NesaParseError(raw);
  }

  const actions = [...remainder.matchAll(/#([A-Z][A-Z0-9_]*)/g)].map((item) => item[1] ?? "");
  const contextRefs = [...remainder.matchAll(/&([A-Z0-9_-]+)/g)].map((item) => `&${item[1] ?? ""}`);
  const priorityMatch = remainder.match(/!(\d{1,2})/);
  const priority = priorityMatch ? Number.parseInt(priorityMatch[1] ?? "5", 10) : 5;

  if (priority < 1 || priority > 10) {
    throw new NesaParseError(raw);
  }

  return {
    senderCallsign: `[${sender}]`,
    intent: intent as NesaIntent,
    targetCallsign: `@${target}`,
    actions,
    contextRefs,
    priority,
    rawPacket: trimmed
  };
}

export function extractNesaPackets(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => PACKET_REGEX.test(line));
}

export function validateNesaPacket(packet: NesaPacket, context: ValidatePacketContext = {}): ValidationResult {
  const errors: ValidationResult["errors"] = [];
  const warnings: ValidationResult["warnings"] = [];
  const maxPacketLength = context.maxPacketLength ?? 2000;

  if (packet.rawPacket.length > maxPacketLength) {
    errors.push({ code: "PACKET_TOO_LONG", message: `Packet exceeds ${maxPacketLength} characters.` });
  }

  const knownAgents = new Map((context.knownAgents ?? []).map((agent) => [agent.callsign, agent]));
  const sender = packet.senderCallsign === "[SYSTEM]" ? undefined : knownAgents.get(packet.senderCallsign);

  if (packet.senderCallsign !== "[SYSTEM]" && !sender) {
    errors.push({ code: "UNKNOWN_SENDER", message: `Unknown sender ${packet.senderCallsign}.` });
  }

  if (sender && !["IDLE", "WORKING"].includes(sender.status)) {
    errors.push({ code: "SENDER_INACTIVE", message: `${sender.callsign} cannot send packets while ${sender.status}.` });
  }

  if (sender && !INTENT_TIERS[packet.intent].has(sender.tier)) {
    errors.push({
      code: "INTENT_NOT_ALLOWED",
      message: `${sender.tier}-tier agents cannot send ${packet.intent}.`
    });
  }

  const target = packet.targetCallsign.replace(/^@/, "");
  const isBroadcast = target === "ALL" || /^[KOEV]-\*$/.test(target);
  if (!isBroadcast && target !== "SYSTEM" && !knownAgents.has(`[${target}]`)) {
    errors.push({ code: "UNKNOWN_TARGET", message: `Unknown target @${target}.` });
  }

  const knownContextRefs = new Set(context.knownContextRefs ?? []);
  for (const ref of packet.contextRefs) {
    if (knownContextRefs.size > 0 && !knownContextRefs.has(ref)) {
      errors.push({ code: "UNKNOWN_CONTEXT", message: `Unknown context ref ${ref}.` });
    }
  }

  if (sender && context.estimatedTokens !== undefined) {
    const used = sender.tokenUsed ?? 0;
    const reserved = sender.tokenReserved ?? 0;
    const budget = sender.tokenBudget ?? 0;
    const available = budget - used - reserved;
    if (budget > 0 && available < context.estimatedTokens) {
      errors.push({ code: "BUDGET_EXCEEDED", message: `${sender.callsign} does not have enough available budget.` });
    } else if (budget > 0 && (used + context.estimatedTokens) / budget > 0.8) {
      warnings.push({ code: "BUDGET_WARNING", message: `${sender.callsign} will exceed 80% budget utilization.` });
    }
  }

  return {
    allowed: errors.length === 0,
    errors,
    warnings
  };
}
