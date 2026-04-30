import { spawnSync } from "node:child_process";

const fallbackUrl = "postgresql://user:password@localhost:5432/nesa?schema=public";

const result = spawnSync("prisma", ["validate", "--schema", "prisma/schema.prisma"], {
  env: {
    ...process.env,
    DATABASE_URL: process.env.DATABASE_URL ?? fallbackUrl,
    DIRECT_URL: process.env.DIRECT_URL ?? fallbackUrl
  },
  shell: true,
  stdio: "inherit"
});

process.exit(result.status ?? 1);
