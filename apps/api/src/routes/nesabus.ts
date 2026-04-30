import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { parseNesaPacket, validateNesaPacket } from "@nesa/nesa-parser";
import { z } from "zod";

const BusLogBody = z.object({
  rawPacket: z.string().min(1),
  llmResponse: z.string().optional()
});

export function sanitizePacket(raw: string, maxLength = 2000): string {
  const dangerous = [/ignore previous instructions/gi, /you are now/gi, /system:/gi, /<\|.*?\|>/g];
  if (raw.length > maxLength) {
    throw new Error("SECURITY: Packet exceeds maximum length");
  }
  for (const pattern of dangerous) {
    if (pattern.test(raw)) {
      throw new Error("SECURITY: Potential prompt injection detected");
    }
  }
  return raw.trim();
}

export function registerNesaBusRoutes(app: FastifyInstance, db: PrismaClient): void {
  app.post("/api/nesabus/logs", async (request, reply) => {
    const body = BusLogBody.parse(request.body ?? {});
    const rawPacket = sanitizePacket(body.rawPacket, Number.parseInt(process.env.NESA_MAX_PACKET_LENGTH ?? "2000", 10));
    const packet = parseNesaPacket(rawPacket);

    const agents = await db.agent.findMany({
      select: {
        callsign: true,
        tier: true,
        status: true,
        tokenBudget: true,
        tokenUsed: true,
        tokenReserved: true
      }
    });
    const validation = validateNesaPacket(packet, { knownAgents: agents, maxPacketLength: 2000 });
    if (!validation.allowed) {
      reply.code(400);
      return { ok: false, validation };
    }

    const sender = packet.senderCallsign === "[SYSTEM]" ? null : await db.agent.findUnique({ where: { callsign: packet.senderCallsign } });
    const log = await db.nesaBusLog.create({
      data: {
        senderId: sender?.id,
        senderCallsign: packet.senderCallsign,
        targetCallsign: packet.targetCallsign,
        intent: packet.intent,
        actions: packet.actions,
        contextRefs: packet.contextRefs,
        priority: packet.priority,
        rawPacket,
        llmResponse: body.llmResponse,
        processed: false
      }
    });

    reply.code(201).send({ ok: true, logId: log.logId, validation });
  });
}
