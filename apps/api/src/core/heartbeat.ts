import { parseNesaPacket } from "@nesa/nesa-parser";
import type { PrismaClient } from "@prisma/client";

interface RawPendingLog {
  log_id: string;
}

export function orderPendingLogs<T extends { priority: number; createdAt: Date }>(logs: T[]): T[] {
  return [...logs].sort((a, b) => b.priority - a.priority || a.createdAt.getTime() - b.createdAt.getTime());
}

export async function processPendingLogs(db: PrismaClient, limit = 10): Promise<number> {
  const ids = await db.$transaction(async (tx: PrismaClient) => {
    const rows = await tx.$queryRaw<RawPendingLog[]>`
      SELECT log_id
      FROM nesabus_logs
      WHERE processed = FALSE
        AND (processing_at IS NULL OR processing_at < NOW() - INTERVAL '30 seconds')
      ORDER BY priority DESC, created_at ASC
      LIMIT ${limit}
      FOR UPDATE SKIP LOCKED
    `;

    for (const row of rows) {
      await tx.nesaBusLog.update({
        where: { logId: row.log_id },
        data: { processingAt: new Date() }
      });
    }

    return rows.map((row: RawPendingLog) => row.log_id);
  });

  for (const id of ids) {
    await processLog(db, id);
  }

  return ids.length;
}

export async function processLog(db: PrismaClient, logId: string): Promise<void> {
  const log = await db.nesaBusLog.findUnique({ where: { logId } });
  if (!log || log.processed) {
    return;
  }

  try {
    parseNesaPacket(log.rawPacket);
    await db.nesaBusLog.update({
      where: { logId },
      data: { processed: true, processedAt: new Date(), errorMessage: null }
    });
  } catch (error) {
    await db.nesaBusLog.update({
      where: { logId },
      data: { errorMessage: error instanceof Error ? error.message : String(error) }
    });
  }
}

export function startHeartbeat(db: PrismaClient, intervalMs: number): NodeJS.Timeout {
  return setInterval(() => {
    processPendingLogs(db).catch((error: unknown) => {
      console.error("[HEARTBEAT] failed", error);
    });
  }, intervalMs);
}
