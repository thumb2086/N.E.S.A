import type { FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "@prisma/client";

function firstHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function requireAgent(db: PrismaClient, request: FastifyRequest, reply: FastifyReply) {
  const callsign = firstHeader(request.headers["x-nesa-agent-callsign"]);
  if (!callsign) {
    reply.code(401);
    throw new Error("Missing x-nesa-agent-callsign header");
  }

  const normalized = callsign.startsWith("[") ? callsign : `[${callsign}]`;
  const agent = await db.agent.findUnique({ where: { callsign: normalized } });
  if (!agent) {
    reply.code(401);
    throw new Error(`Unknown agent ${normalized}`);
  }

  return agent;
}
