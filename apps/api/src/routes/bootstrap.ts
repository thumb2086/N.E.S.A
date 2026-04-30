import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { bootstrapCompany } from "../core/bootstrap.js";

const BootstrapBody = z.object({
  companyName: z.string().min(1).optional()
});

export function registerBootstrapRoutes(app: FastifyInstance, db: PrismaClient): void {
  app.post("/api/bootstrap", async (request, reply) => {
    const body = BootstrapBody.parse(request.body ?? {});
    const result = await bootstrapCompany(db, body.companyName ?? process.env.NESA_COMPANY_NAME ?? "NESA Demo Corp");
    reply.send(result);
  });
}
