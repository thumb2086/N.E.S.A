export interface Env {
  apiPort: number;
  nesaInternalApiKey: string;
  nesaEndpoint: string;
  companyName: string;
  companyTotalPool: number;
  heartbeatIntervalMs: number;
  maxPacketLength: number;
}

export function readEnv(source: NodeJS.ProcessEnv = process.env): Env {
  return {
    apiPort: Number.parseInt(source.API_PORT ?? "4000", 10),
    nesaInternalApiKey: source.NESA_INTERNAL_API_KEY ?? "nesa_internal_dev_change_me",
    nesaEndpoint: source.NESA_ENDPOINT ?? "http://localhost:4000",
    companyName: source.NESA_COMPANY_NAME ?? "NESA Demo Corp",
    companyTotalPool: Number.parseInt(source.NESA_COMPANY_TOTAL_POOL ?? "5000000", 10),
    heartbeatIntervalMs: Number.parseInt(source.NESA_HEARTBEAT_INTERVAL_MS ?? "10000", 10),
    maxPacketLength: Number.parseInt(source.NESA_MAX_PACKET_LENGTH ?? "2000", 10)
  };
}
