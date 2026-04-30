export interface PricingTier {
  inputCentsPerMToken: number;
  outputCentsPerMToken: number;
}

export const PRICING: Record<string, PricingTier> = {
  "claude-opus-4-5": { inputCentsPerMToken: 1500, outputCentsPerMToken: 7500 },
  "claude-sonnet-4-5": { inputCentsPerMToken: 300, outputCentsPerMToken: 1500 },
  "claude-haiku-4-5": { inputCentsPerMToken: 25, outputCentsPerMToken: 125 },
  "gpt-4o": { inputCentsPerMToken: 250, outputCentsPerMToken: 1000 },
  "gpt-4o-mini": { inputCentsPerMToken: 15, outputCentsPerMToken: 60 },
  "gemini-2.5-pro": { inputCentsPerMToken: 125, outputCentsPerMToken: 500 }
};

export function calculateCostCents(model: string, inputTokens: number, outputTokens: number): number {
  const pricing = PRICING[model];
  if (!pricing) {
    return 0;
  }

  return Math.ceil(
    (inputTokens / 1_000_000) * pricing.inputCentsPerMToken +
      (outputTokens / 1_000_000) * pricing.outputCentsPerMToken
  );
}

export function inferProvider(model: string): "anthropic" | "openai" | "google" | "unknown" {
  if (model.startsWith("claude")) {
    return "anthropic";
  }
  if (model.startsWith("gpt")) {
    return "openai";
  }
  if (model.startsWith("gemini")) {
    return "google";
  }
  return "unknown";
}
