import { Router, type IRouter, type Request, type Response } from "express";
import { verifyLicense, getLicenseWithReset, createFreeLicense } from "../lib/licenses";
import { PLAN_CONFIGS } from "../lib/plans";

const router: IRouter = Router();

// Verify an existing license key
router.post("/auth/verify", (req: Request, res: Response) => {
  const { licenseKey } = req.body as { licenseKey?: string };

  if (!licenseKey || typeof licenseKey !== "string") {
    res.status(400).json({ valid: false, error: "licenseKey is required" });
    return;
  }

  const entry = getLicenseWithReset(licenseKey.trim());

  if (!entry) {
    res.json({ valid: false });
    return;
  }

  const config = PLAN_CONFIGS[entry.plan];

  res.json({
    valid: true,
    email: entry.email,
    plan: entry.plan,
    checksUsed: entry.checksUsed,
    maxChecks: config.maxChecks === -1 ? "unlimited" : config.maxChecks,
    checksRemaining:
      config.maxChecks === -1
        ? "unlimited"
        : Math.max(0, config.maxChecks - entry.checksUsed),
    features: Array.from(config.features),
    checksResetAt: entry.checksResetAt || null,
  });
});

// Register a free license key (no payment required)
router.post("/auth/register-free", (req: Request, res: Response) => {
  const { email } = req.body as { email?: string };
  const entry = createFreeLicense(email ?? "");

  res.status(201).json({
    licenseKey: entry.licenseKey,
    plan: entry.plan,
    email: entry.email,
    maxChecks: PLAN_CONFIGS["FREE"].maxChecks,
    features: Array.from(PLAN_CONFIGS["FREE"].features),
    message: "Free license created. You have 5 lifetime GSTIN checks.",
  });
});

export default router;
