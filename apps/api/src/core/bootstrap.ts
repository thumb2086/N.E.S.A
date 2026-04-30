import type { PrismaClient } from "@prisma/client";

const DEFAULT_AGENTS = [
  {
    callsign: "[K-CEO]",
    displayName: "Chief Executive Officer",
    tier: "K",
    roleCode: "CEO",
    llmModel: "claude-opus-4-5",
    tokenBudget: 50000,
    systemPrompt:
      "你是這家公司的 CEO。你只負責最高層級策略決策，不寫代碼，不做細節。策略需先取得 Board approval。"
  },
  {
    callsign: "[O-PM]",
    displayName: "Project Manager",
    tier: "O",
    roleCode: "PM",
    llmModel: "claude-sonnet-4-5",
    tokenBudget: 150000,
    systemPrompt:
      "你是專案經理。你負責將策略拆成工單、派工、追蹤進度，並向 CEO 與人類 Board 彙報。"
  },
  {
    callsign: "[E-BACKEND]",
    displayName: "Backend Engineer",
    tier: "E",
    roleCode: "BACKEND",
    llmModel: "claude-haiku-4-5",
    tokenBudget: 300000,
    systemPrompt: "你是後端工程師。你只執行指派給你的工單，完成後以 RPT 回報。"
  },
  {
    callsign: "[V-SEC]",
    displayName: "Security Auditor",
    tier: "V",
    roleCode: "SEC",
    llmModel: "gpt-4o-mini",
    tokenBudget: 80000,
    systemPrompt: "你是安全稽核員。監控預算、掃描安全問題，異常時以 ERR 通報 K-CEO。"
  }
];

export async function bootstrapCompany(db: PrismaClient, companyName: string): Promise<{ companyId: string; agents: string[] }> {
  const slug = companyName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const company = await db.company.upsert({
    where: { slug },
    update: { name: companyName },
    create: {
      name: companyName,
      slug,
      totalPool: Number.parseInt(process.env.NESA_COMPANY_TOTAL_POOL ?? "5000000", 10)
    }
  });

  const agents: string[] = [];
  for (const agent of DEFAULT_AGENTS) {
    await db.agent.upsert({
      where: { callsign: agent.callsign },
      update: {
        companyId: company.id,
        displayName: agent.displayName,
        tier: agent.tier,
        roleCode: agent.roleCode,
        llmModel: agent.llmModel,
        tokenBudget: agent.tokenBudget,
        systemPrompt: agent.systemPrompt
      },
      create: {
        ...agent,
        companyId: company.id,
        status: "IDLE",
        entropy: 0
      }
    });
    agents.push(agent.callsign);
  }

  await db.systemEvent.create({
    data: {
      eventType: "COMPANY_BOOTSTRAPPED",
      severity: "INFO",
      message: `${companyName} bootstrapped with ${agents.length} agents`,
      metadata: { agents }
    }
  });

  return { companyId: company.id, agents };
}
