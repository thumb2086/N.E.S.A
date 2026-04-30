import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { requireAgent } from "./auth.js";

function monthStart(date = new Date()): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

export function registerAgentRoutes(app: FastifyInstance, db: PrismaClient): void {
  app.get("/api/agents/me", async (request, reply) => {
    const agent = await requireAgent(db, request, reply);
    const manager = agent.spawnedBy ? await db.agent.findUnique({ where: { id: agent.spawnedBy } }) : null;
    const directReports = await db.agent.findMany({
      where: { spawnedBy: agent.id, status: { not: "RETIRED" } },
      select: { id: true, callsign: true, tier: true, status: true }
    });
    const costThisPeriod = await db.costEvent.aggregate({
      _sum: { costCents: true, inputTokens: true, outputTokens: true },
      where: { agentId: agent.id, billingPeriodStart: { gte: monthStart() } }
    });
    const pendingCount = await db.workOrder.count({
      where: { assigneeId: agent.id, status: { in: ["PENDING", "IN_PROGRESS", "BLOCKED"] } }
    });

    reply.send({
      id: agent.id,
      callsign: agent.callsign,
      displayName: agent.displayName,
      tier: agent.tier,
      roleCode: agent.roleCode,
      companyId: agent.companyId,
      llmModel: agent.llmModel,
      adapterType: agent.adapterType,
      reportsTo: manager ? { id: manager.id, callsign: manager.callsign } : null,
      directReports,
      budget: {
        tokenBudget: agent.tokenBudget,
        tokenUsed: agent.tokenUsed,
        tokenReserved: agent.tokenReserved,
        tokenAvailable: agent.tokenBudget - agent.tokenUsed - agent.tokenReserved,
        utilizationPct: ((agent.tokenUsed / agent.tokenBudget) * 100).toFixed(1),
        costCentsThisPeriod: costThisPeriod._sum.costCents ?? 0,
        budgetCycle: agent.budgetCycle,
        budgetResetAt: agent.budgetResetAt
      },
      health: {
        status: agent.status,
        entropy: agent.entropy,
        lastHeartbeat: agent.lastHeartbeat
      },
      inbox: { pendingCount }
    });
  });
}
