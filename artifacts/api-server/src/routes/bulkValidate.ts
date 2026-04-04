import { Router, type IRouter, type Request, type Response } from "express";
import axios from "axios";
import { requireFeature } from "../middleware/licenseAuth";
import { getLicenseWithReset, incrementCheckCount } from "../lib/licenses";
import { PLAN_CONFIGS } from "../lib/plans";
import { getCached, saveToCache } from "../lib/gstinCache";
import { logError } from "../lib/errorLogger";

const router: IRouter = Router();

const MAX_BATCH = 50;
const API_DELAY_MS = 200; // 5 per second

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

interface GSTINResult {
  gstin: string;
  cached: boolean;
  status: "found" | "not_found" | "error" | "limit_reached" | "invalid_format";
  businessName: string | null;
  tradeName: string | null;
  registrationStatus: string | null;
  stateCode: string | null;
  error: string | null;
}

function isValidGSTINFormat(gstin: string): boolean {
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gstin.trim().toUpperCase());
}

function extractFields(data: Record<string, unknown>): Pick<GSTINResult, "businessName" | "tradeName" | "registrationStatus" | "stateCode"> {
  // GSTINcheck API wraps data inside a "data" field
  const inner = (data["data"] as Record<string, unknown>) ?? data;
  return {
    businessName: (inner["lgnm"] as string) ?? (inner["tradeNam"] as string) ?? null,
    tradeName: (inner["tradeNam"] as string) ?? null,
    registrationStatus: (inner["sts"] as string) ?? null,
    stateCode: (inner["stj"] as string) ?? null,
  };
}

router.post(
  "/bulk-validate",
  requireFeature("gstin-validate"),
  async (req: Request, res: Response) => {
    const { gstins } = req.body as { gstins?: unknown };

    if (!Array.isArray(gstins) || gstins.length === 0) {
      res.status(400).json({ error: "Body must include a non-empty 'gstins' array." });
      return;
    }

    if (gstins.length > MAX_BATCH) {
      res.status(400).json({
        error: `Maximum ${MAX_BATCH} GSTINs per request. You sent ${gstins.length}.`,
      });
      return;
    }

    const apiKey = process.env["GSTINCHECK_API_KEY"];
    if (!apiKey) {
      res.status(500).json({ error: "GSTINCHECK_API_KEY is not configured" });
      return;
    }

    const license = req.license!;
    const config = PLAN_CONFIGS[license.plan];

    // How many checks does this user have left?
    const entry = getLicenseWithReset(license.licenseKey)!;
    const checksRemaining =
      config.maxChecks === -1
        ? Infinity
        : Math.max(0, config.maxChecks - entry.checksUsed);

    const results: GSTINResult[] = [];
    let apiCalled = 0;
    let cacheHits = 0;
    let checksConsumed = 0;

    for (let i = 0; i < gstins.length; i++) {
      const raw = String(gstins[i]).trim().toUpperCase();

      // Format check
      if (!isValidGSTINFormat(raw)) {
        results.push({
          gstin: raw,
          cached: false,
          status: "invalid_format",
          businessName: null,
          tradeName: null,
          registrationStatus: null,
          stateCode: null,
          error: "Invalid GSTIN format. Must be 15 characters matching the GST pattern.",
        });
        continue; // Don't count invalid formats against check quota
      }

      // Check limit
      if (checksConsumed >= checksRemaining) {
        results.push({
          gstin: raw,
          cached: false,
          status: "limit_reached",
          businessName: null,
          tradeName: null,
          registrationStatus: null,
          stateCode: null,
          error: `Check limit reached. ${config.maxChecks === -1 ? "Unlimited" : config.maxChecks} checks allowed on ${license.plan} plan.`,
        });
        continue;
      }

      // Cache lookup
      const cached = getCached(raw);
      if (cached) {
        const data = cached as Record<string, unknown>;
        const fields = extractFields(data);
        const flag = data["flag"] as boolean | undefined;
        results.push({
          gstin: raw,
          cached: true,
          status: flag === false ? "not_found" : "found",
          ...fields,
          error: null,
        });
        cacheHits++;
        incrementCheckCount(license.licenseKey);
        checksConsumed++;
        continue;
      }

      // API call — enforce 200ms delay between calls (5/sec)
      if (apiCalled > 0) await sleep(API_DELAY_MS);

      try {
        const response = await axios.get(
          `https://sheet.gstincheck.co.in/check/${apiKey}/${raw}`,
          { timeout: 10000 }
        );
        const data = response.data as Record<string, unknown>;
        saveToCache(raw, data);
        const fields = extractFields(data);
        const flag = data["flag"] as boolean | undefined;
        results.push({
          gstin: raw,
          cached: false,
          status: flag === false ? "not_found" : "found",
          ...fields,
          error: null,
        });
        apiCalled++;
        incrementCheckCount(license.licenseKey);
        checksConsumed++;
      } catch (err) {
        logError("bulk-validate", `API call failed for GSTIN ${raw}`, err);
        results.push({
          gstin: raw,
          cached: false,
          status: "error",
          businessName: null,
          tradeName: null,
          registrationStatus: null,
          stateCode: null,
          error: "GSTIN service temporarily unavailable. Please retry this GSTIN.",
        });
        apiCalled++;
        // Don't count failed calls against quota
      }
    }

    const updatedEntry = getLicenseWithReset(license.licenseKey);
    const checksUsedNow = updatedEntry?.checksUsed ?? entry.checksUsed;

    res.json({
      summary: {
        requested: gstins.length,
        processed: results.length,
        found: results.filter(r => r.status === "found").length,
        notFound: results.filter(r => r.status === "not_found").length,
        cached: cacheHits,
        apiCalled,
        invalidFormat: results.filter(r => r.status === "invalid_format").length,
        errors: results.filter(r => r.status === "error").length,
        limitReached: results.filter(r => r.status === "limit_reached").length,
      },
      usage: {
        plan: license.plan,
        checksConsumed,
        checksUsedTotal: checksUsedNow,
        maxChecks: config.maxChecks === -1 ? "unlimited" : config.maxChecks,
        checksRemaining:
          config.maxChecks === -1
            ? "unlimited"
            : Math.max(0, config.maxChecks - checksUsedNow),
      },
      results,
    });
  }
);

export default router;
