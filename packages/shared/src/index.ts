export const TIERS = ["K", "O", "E", "V"] as const;
export type Tier = (typeof TIERS)[number];

export const INTENTS = ["ACT", "QRY", "RPT", "ERR", "SYN", "BRD"] as const;
export type NesaIntent = (typeof INTENTS)[number];

export const AGENT_STATUSES = ["IDLE", "WORKING", "HALTED", "BANKRUPT", "RETIRED"] as const;
export type AgentStatus = (typeof AGENT_STATUSES)[number];

export const WORK_ORDER_STATUSES = [
  "BACKLOG",
  "PENDING",
  "IN_PROGRESS",
  "REVIEW",
  "BLOCKED",
  "DONE",
  "FAILED",
  "CANCELLED"
] as const;
export type WorkOrderStatus = (typeof WORK_ORDER_STATUSES)[number];

export type ApprovalStatus = "pending" | "approved" | "rejected" | "revision_requested" | "resubmitted";
export type ApprovalType = "ceo_strategy" | "spawn_agent" | "deploy_production" | "custom";

export interface NesaPacket {
  senderCallsign: string;
  intent: NesaIntent;
  targetCallsign: string;
  actions: string[];
  contextRefs: string[];
  priority: number;
  rawPacket: string;
}

export interface Agent {
  id: string;
  callsign: string;
  displayName?: string;
  tier: Tier;
  roleCode: string;
  llmModel: string;
  tokenBudget: number;
  tokenUsed: number;
  tokenReserved: number;
  entropy: number;
  status: AgentStatus;
  adapterType?: string;
  companyId?: string;
}

export interface WorkOrder {
  ticketId: string;
  title: string;
  description?: string;
  status: WorkOrderStatus;
  priority: number;
  assigneeId?: string;
  creatorId?: string;
  contextRefs: string[];
  estimatedTokens?: number;
  actualTokens?: number;
  checkedOutBy?: string;
}

export interface Approval {
  id: string;
  companyId: string;
  type: ApprovalType;
  status: ApprovalStatus;
  requestedBy: string;
  reviewedBy?: string;
  payload: Record<string, unknown>;
  reviewNote?: string;
}

export interface CostEvent {
  id: string;
  companyId: string;
  agentId: string;
  provider: "anthropic" | "openai" | "google" | "unknown";
  model: string;
  inputTokens: number;
  outputTokens: number;
  costCents: number;
  billingPeriodStart: string;
  billingPeriodEnd: string;
}

export interface ValidationIssue {
  code: string;
  message: string;
}

export interface ValidationResult {
  allowed: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}
