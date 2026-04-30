import { buildApp } from "./app.js";
import { startHeartbeat } from "./core/heartbeat.js";
import { prisma } from "./db/prisma.js";
import { readEnv } from "./env.js";

const env = readEnv();
const app = buildApp({ db: prisma });

startHeartbeat(prisma, env.heartbeatIntervalMs);

try {
  await app.listen({ port: env.apiPort, host: "0.0.0.0" });
  app.log.info(`N.E.S.A. API listening on ${env.apiPort}`);
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
