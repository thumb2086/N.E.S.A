import type { PrismaClient } from "@prisma/client";

export interface EntropyDecision {
  entropy: number;
  status: "IDLE" | "WORKING" | "HALTED" | "BANKRUPT" | "RETIRED";
  instruction: string;
}

export function buildEntropyInstruction(entropy: number): string {
  if (entropy > 80) {
    return "系統警告：你目前處於高亂度狀態。請停止執行並等待 CACHE_CLEAR。";
  }
  if (entropy > 50) {
    return "請深思熟慮後再回應，逐步確認每個假設。";
  }
  return "";
}

export function nextEntropyState(currentEntropy: number, delta: number, currentStatus: EntropyDecision["status"]): EntropyDecision {
  const entropy = Math.min(100, Math.max(0, currentEntropy + delta));
  const status = entropy > 80 && currentStatus !== "BANKRUPT" && currentStatus !== "RETIRED" ? "HALTED" : currentStatus;

  return {
    entropy,
    status,
    instruction: buildEntropyInstruction(entropy)
  };
}

export async function increaseEntropy(db: PrismaClient, agentId: string, delta: number, reason: string): Promise<EntropyDecision> {
  const agent = await db.agent.findUnique({ where: { id: agentId } });
  if (!agent) {
    throw new Error(`Agent not found: ${agentId}`);
  }

  const next = nextEntropyState(agent.entropy, delta, agent.status as EntropyDecision["status"]);
  await db.$transaction([
    db.agent.update({
      where: { id: agentId },
      data: { entropy: next.entropy, status: next.status }
    }),
    db.systemEvent.create({
      data: {
        eventType: next.status === "HALTED" ? "ENTROPY_HALTED" : "ENTROPY_INCREASED",
        severity: next.status === "HALTED" ? "ERROR" : "WARN",
        relatedAgent: agentId,
        message: reason,
        metadata: { delta, entropy: next.entropy }
      }
    })
  ]);

  return next;
}
