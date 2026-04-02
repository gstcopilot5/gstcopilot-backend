export type Plan = "FREE" | "STARTER" | "PRO";

export interface PlanConfig {
  maxChecks: number;
  checkReset: "none" | "monthly";
  features: Set<string>;
}

export const PLAN_CONFIGS: Record<Plan, PlanConfig> = {
  FREE: {
    maxChecks: 5,
    checkReset: "none",
    features: new Set(["hsn", "tax-rate"]),
  },
  STARTER: {
    maxChecks: 300,
    checkReset: "monthly",
    features: new Set([
      "hsn",
      "tax-rate",
      "gstin-validate",
      "itc-mismatch",
      "reconcile",
      "dispute-text",
      "auto-detect",
    ]),
  },
  PRO: {
    maxChecks: -1,
    checkReset: "monthly",
    features: new Set([
      "hsn",
      "tax-rate",
      "gstin-validate",
      "itc-mismatch",
      "reconcile",
      "dispute-text",
      "auto-detect",
      "export",
    ]),
  },
};

export function planFromAmount(amountInPaise: number): Plan {
  if (amountInPaise >= 99900) return "PRO";
  if (amountInPaise >= 49900) return "STARTER";
  return "FREE";
}

export function nextMonthReset(): string {
  const now = new Date();
  const reset = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return reset.toISOString();
}
