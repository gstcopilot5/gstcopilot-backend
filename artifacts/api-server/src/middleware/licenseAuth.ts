import { type Request, type Response, type NextFunction } from "express";
import { getLicenseWithReset, type LicenseEntry } from "../lib/licenses";
import { PLAN_CONFIGS } from "../lib/plans";

declare global {
  namespace Express {
    interface Request {
      license?: LicenseEntry;
    }
  }
}

export function requireFeature(feature: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = (req.headers["x-license-key"] as string | undefined)?.trim();

    if (!key) {
      res.status(401).json({
        error: "missing_license",
        message: "Provide your license key in the x-license-key header. Get a free key at POST /api/auth/register-free",
      });
      return;
    }

    const entry = getLicenseWithReset(key);

    if (!entry) {
      res.status(401).json({ error: "invalid_license", message: "License key not found" });
      return;
    }

    const config = PLAN_CONFIGS[entry.plan];

    if (!config.features.has(feature)) {
      res.status(403).json({
        error: "plan_insufficient",
        message: `Feature '${feature}' is not available on the ${entry.plan} plan. Upgrade to access this feature.`,
        currentPlan: entry.plan,
      });
      return;
    }

    req.license = entry;
    next();
  };
}

export function requireGstinCheck() {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = (req.headers["x-license-key"] as string | undefined)?.trim();

    if (!key) {
      res.status(401).json({
        error: "missing_license",
        message: "Provide your license key in the x-license-key header.",
      });
      return;
    }

    const entry = getLicenseWithReset(key);

    if (!entry) {
      res.status(401).json({ error: "invalid_license", message: "License key not found" });
      return;
    }

    const config = PLAN_CONFIGS[entry.plan];

    if (!config.features.has("gstin-validate")) {
      res.status(403).json({
        error: "plan_insufficient",
        message: `GSTIN validation is not available on the ${entry.plan} plan.`,
        currentPlan: entry.plan,
      });
      return;
    }

    if (config.maxChecks !== -1 && entry.checksUsed >= config.maxChecks) {
      res.status(429).json({
        error: "limit_exceeded",
        message: `You have used all ${config.maxChecks} GSTIN checks for your ${entry.plan} plan.${
          config.checkReset === "monthly" ? " Your limit resets next month." : ""
        }`,
        checksUsed: entry.checksUsed,
        maxChecks: config.maxChecks,
        plan: entry.plan,
      });
      return;
    }

    req.license = entry;
    next();
  };
}
