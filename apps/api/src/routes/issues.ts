import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { requireAgent } from "./auth.js";

const CheckoutBody = z.object({
  expectedStatuses: z.array(z.string()).default(["PENDING", "BLOCKED"]),
  runId: z.string().uuid().optional()
});

const ReleaseBody = z.object({
  reason: z.string().optional()
});

const CommentBody = z.object({
  body: z.string().min(1),
  runId: z.string().uuid().optional()
});

function parseMentions(body: string): string[] {
  const matches = body.matchAll(/@([KOEV]-[A-Z0-9-]+)/g);
  return [...new Set([...matches].map((match) => `[${match[1]}]`))];
}

export function registerIssueRoutes(app: FastifyInstance, db: PrismaClient): void {
  app.post<{ Params: { ticketId: string } }>("/api/issues/:ticketId/checkout", async (request, reply) => {
    const agent = await requireAgent(db, request, reply);
    const body = CheckoutBody.parse(request.body ?? {});
    const ticketId = request.params.ticketId;

    try {
      const result = await db.$transaction(async (tx: PrismaClient) => {
        const rows = await tx.$queryRaw<
          { ticket_id: string; status: string; checked_out_by: string | null; started_at: Date | null }[]
        >`
          SELECT ticket_id, status, checked_out_by, started_at
          FROM work_orders
          WHERE ticket_id = ${ticketId}
          FOR UPDATE NOWAIT
        `;

        const ticket = rows[0];
        if (!ticket) {
          throw Object.assign(new Error("Ticket not found"), { statusCode: 404 });
        }
        if (ticket.checked_out_by && ticket.checked_out_by !== agent.id) {
          throw Object.assign(new Error(`Checked out by ${ticket.checked_out_by}`), { statusCode: 409 });
        }
        if (!body.expectedStatuses.includes(ticket.status)) {
          throw Object.assign(new Error(`Unexpected status: ${ticket.status}`), { statusCode: 409 });
        }

        return tx.workOrder.update({
          where: { ticketId },
          data: {
            status: "IN_PROGRESS",
            checkedOutBy: agent.id,
            checkedOutAt: new Date(),
            checkoutRunId: body.runId,
            startedAt: ticket.started_at ?? new Date()
          }
        });
      });

      await db.activityTrail.create({
        data: {
          actorType: "agent",
          actorId: agent.id,
          actorLabel: agent.callsign,
          action: "TICKET_CHECKED_OUT",
          entityType: "work_order",
          entityId: ticketId,
          ticketId
        }
      });

      reply.send(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const statusCode = typeof error === "object" && error !== null && "statusCode" in error ? Number(error.statusCode) : 500;
      reply.code(message.includes("could not obtain lock") ? 409 : statusCode).send({ error: message });
    }
  });

  app.post<{ Params: { ticketId: string } }>("/api/issues/:ticketId/release", async (request, reply) => {
    const agent = await requireAgent(db, request, reply);
    const body = ReleaseBody.parse(request.body ?? {});
    const ticketId = request.params.ticketId;
    const ticket = await db.workOrder.findUnique({ where: { ticketId } });
    if (!ticket) {
      reply.code(404).send({ error: "Ticket not found" });
      return;
    }
    if (ticket.checkedOutBy !== agent.id) {
      reply.code(403).send({ error: "You do not own this ticket" });
      return;
    }

    await db.$transaction([
      db.workOrder.update({
        where: { ticketId },
        data: {
          status: "PENDING",
          checkedOutBy: null,
          checkedOutAt: null,
          checkoutRunId: null
        }
      }),
      db.issueComment.create({
        data: {
          ticketId,
          authorId: agent.id,
          authorType: "agent",
          body: `## 工單釋放\n\n**原因：** ${body.reason ?? "未說明"}\n\n此工單已釋放，可由其他 Agent 接手。`,
          mentions: []
        }
      }),
      db.activityTrail.create({
        data: {
          actorType: "agent",
          actorId: agent.id,
          actorLabel: agent.callsign,
          action: "TICKET_RELEASED",
          entityType: "work_order",
          entityId: ticketId,
          beforeState: { checkedOutBy: agent.id, status: ticket.status },
          afterState: { checkedOutBy: null, status: "PENDING" },
          ticketId
        }
      })
    ]);

    reply.send({ ok: true });
  });

  app.post<{ Params: { ticketId: string } }>("/api/issues/:ticketId/comments", async (request, reply) => {
    const agent = await requireAgent(db, request, reply);
    const body = CommentBody.parse(request.body ?? {});
    const ticketId = request.params.ticketId;
    const mentions = parseMentions(body.body);
    const comment = await db.issueComment.create({
      data: {
        ticketId,
        authorId: agent.id,
        authorType: "agent",
        body: body.body,
        mentions,
        runId: body.runId
      }
    });

    for (const callsign of mentions) {
      const target = await db.agent.findUnique({ where: { callsign } });
      if (!target || ["BANKRUPT", "RETIRED", "HALTED"].includes(target.status)) {
        continue;
      }
      const normalized = callsign.replace(/[\[\]]/g, "");
      await db.nesaBusLog.create({
        data: {
          senderCallsign: "[SYSTEM]",
          targetCallsign: callsign.replace("[", "@").replace("]", ""),
          intent: "ACT",
          actions: ["MENTION_WAKE"],
          contextRefs: [`&TKT_${ticketId}`],
          priority: 7,
          rawPacket: `[SYSTEM] ACT @${normalized} #MENTION_WAKE &TKT_${ticketId} !7`,
          processed: false
        }
      });
    }

    await db.activityTrail.create({
      data: {
        actorType: "agent",
        actorId: agent.id,
        actorLabel: agent.callsign,
        action: "COMMENT_ADDED",
        entityType: "work_order",
        entityId: ticketId,
        ticketId
      }
    });

    reply.code(201).send(comment);
  });
}
