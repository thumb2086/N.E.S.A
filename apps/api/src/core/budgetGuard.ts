import type { PrismaClient } from "@prisma/client";

export interface BudgetAgentSnapshot {
  id: string;
  callsign: string;
  status: string;
  tokenBudget: number;
  tokenUsed: number;
  tokenReserved: number;
}

export interface BudgetAssessment {
  allowed: boolean;
  reason?: string;
  shouldWarn: boolean;
  shouldBankrupt: boolean;
}

export function assessBudget(agent: BudgetAgentSnapshot, estimatedTokens: number): BudgetAssessment {
  if (agent.status === "BANKRUPT") {
    return {
      allowed: false,
      reason: "BANKRUPT: Agent has exceeded budget",
      shouldWarn: false,
      shouldBankrupt: false
    };
  }

  if (agent.status === "HALTED") {
    return {
      allowed: false,
      reason: "HALTED: Agent requires CACHE_CLEAR",
      shouldWarn: false,
      shouldBankrupt: false
    };
  }

  const available = agent.tokenBudget - agent.tokenUsed - agent.tokenReserved;
  if (available < estimatedTokens) {
    return {
      allowed: false,
      reason: "BANKRUPT: Insufficient budget",
      shouldWarn: false,
      shouldBankrupt: true
    };
  }

  return {
    allowed: true,
    shouldWarn: (agent.tokenUsed + estimatedTokens) / agent.tokenBudget > 0.8,
    shouldBankrupt: false
  };
}

export async function checkBudgetAndReserve(
  db: PrismaClient,
  agentId: string,
  estimatedTokens: number
): Promise<{ allowed: boolean; reason?: string }> {
  const agent = await db.agent.findUnique({ where: { id: agentId } });
  if (!agent) {
    return { allowed: false, reason: "Agent not found" };
  }

  const assessment = assessBudget(agent, estimatedTokens);
  if (assessment.shouldBankrupt) {
    await triggerBankruptcy(db, agent.id, agent.callsign);
  }

  if (!assessment.allowed) {
    return assessment.reason ? { allowed: false, reason: assessment.reason } : { allowed: false };
  }

  if (assessment.shouldWarn) {
    await sendBudgetWarning(db, agent.callsign, 5);
  }

  await db.agent.update({
    where: { id: agentId },
    data: { tokenReserved: { increment: estimatedTokens } }
  });

  return { allowed: true };
}

export async function triggerBankruptcy(db: PrismaClient, agentId: string, callsign: string): Promise<void> {
  const normalized = callsign.replace(/[\[\]]/g, "");
  await db.$transaction([
    db.agent.update({
      where: { id: agentId },
      data: { status: "BANKRUPT" }
    }),
    db.systemEvent.create({
      data: {
        eventType: "BANKRUPTCY_TRIGGERED",
        severity: "CRITICAL",
        relatedAgent: agentId,
        message: `${callsign} exceeded available budget`
      }
    }),
    db.nesaBusLog.create({
      data: {
        senderCallsign: "[V-SEC]",
        targetCallsign: "@K-CEO",
        intent: "ERR",
        actions: ["BUDGET_ALERT"],
        contextRefs: [`&AGT_${normalized}`],
        priority: 10,
        rawPacket: `[V-SEC] ERR @K-CEO #BUDGET_ALERT &AGT_${normalized} !10`,
        processed: false
      }
    })
  ]);
}

async function sendBudgetWarning(db: PrismaClient, callsign: string, priority: number): Promise<void> {
  const normalized = callsign.replace(/[\[\]]/g, "");
  await db.nesaBusLog.create({
    data: {
      senderCallsign: "[V-SEC]",
      targetCallsign: `@${normalized}`,
      intent: "ERR",
      actions: ["BUDGET_ALERT"],
      contextRefs: [`&AGT_${normalized}`],
      priority,
      rawPacket: `[V-SEC] ERR @${normalized} #BUDGET_ALERT &AGT_${normalized} !${priority}`,
      processed: false
    }
  });
}
