import type { PrismaClient } from "@prisma/client";
import { describe, expect, test } from "vitest";
import { buildApp } from "./app.js";

describe("api smoke", () => {
  test("GET /health", async () => {
    const app = buildApp({ db: {} as PrismaClient });
    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ ok: true, service: "nesa-api" });
  });
});
