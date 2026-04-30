import Fastify from "fastify";
import type { PrismaClient } from "@prisma/client";
import { registerAgentRoutes } from "./routes/agents.js";
import { registerBootstrapRoutes } from "./routes/bootstrap.js";
import { registerIssueRoutes } from "./routes/issues.js";
import { registerNesaBusRoutes } from "./routes/nesabus.js";

export interface AppOptions {
  db: PrismaClient;
}

export function buildApp(options: AppOptions) {
  const app = Fastify({ logger: true });

  app.get("/health", async () => ({
    ok: true,
    service: "nesa-api",
    version: "0.1.0"
  }));

  registerBootstrapRoutes(app, options.db);
  registerAgentRoutes(app, options.db);
  registerNesaBusRoutes(app, options.db);
  registerIssueRoutes(app, options.db);

  return app;
}
