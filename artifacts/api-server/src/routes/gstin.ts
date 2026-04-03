import { Router, type IRouter, type Request, type Response } from "express";
import axios from "axios";
import { requireGstinCheck } from "../middleware/licenseAuth";
import { incrementCheckCount, getLicenseWithReset } from "../lib/licenses";
import { PLAN_CONFIGS } from "../lib/plans";
import { getCached, saveToCache } from "../lib/gstinCache";
import { logError } from "../lib/errorLogger";

const router: IRouter = Router();

router.get(
  "/validate-gstin/:gstin",
  requireGstinCheck(),
  async (req: Request, res: Response) => {
    try {
      const { gstin } = req.params;
      const apiKey = process.env["GSTINCHECK_API_KEY"];

      if (!apiKey) {
        res.status(500).json({ error: "GSTINCHECK_API_KEY is not configured" });
        return;
      }

      const license = req.license!;
      const config = PLAN_CONFIGS[license.plan];

      // 1. Check cache first
      const cached = getCached(gstin);
      if (cached) {
        req.log.info({ gstin }, "GSTIN cache hit — skipping API call");
        incrementCheckCount(license.licenseKey);
        const updated = getLicenseWithReset(license.licenseKey);
        const checksUsed = updated?.checksUsed ?? license.checksUsed + 1;
        const maxChecks = config.maxChecks;
        res.json({
          ...(cached as object),
          _cache: { hit: true },
          _usage: {
            plan: license.plan,
            checksUsed,
            maxChecks: maxChecks === -1 ? "unlimited" : maxChecks,
            checksRemaining: maxChecks === -1 ? "unlimited" : Math.max(0, maxChecks - checksUsed),
          },
        });
        return;
      }

      // 2. Not in cache — call GSTINcheck API
      let responseData: unknown;
      try {
        const response = await axios.get(
          `https://sheet.gstincheck.co.in/check/${apiKey}/${gstin}`,
          { timeout: 10000 }
        );
        responseData = response.data;
        saveToCache(gstin, responseData);
        req.log.info({ gstin }, "GSTIN result fetched from API and cached for 24 h");
      } catch (apiErr) {
        logError("gstin-api", `GSTINcheck API call failed for ${gstin}`, apiErr);
        res.status(503).json({
          error: "gstin_service_unavailable",
          message: "GSTIN service is temporarily unavailable. Please try again in a few minutes.",
        });
        return;
      }

      incrementCheckCount(license.licenseKey);
      const updated = getLicenseWithReset(license.licenseKey);
      const checksUsed = updated?.checksUsed ?? license.checksUsed + 1;
      const maxChecks = config.maxChecks;

      res.json({
        ...(responseData as object),
        _cache: { hit: false },
        _usage: {
          plan: license.plan,
          checksUsed,
          maxChecks: maxChecks === -1 ? "unlimited" : maxChecks,
          checksRemaining: maxChecks === -1 ? "unlimited" : Math.max(0, maxChecks - checksUsed),
        },
      });
    } catch (err) {
      logError("gstin-route", "Unexpected error in validate-gstin route", err);
      res.status(500).json({
        error: "unexpected_error",
        message: "An unexpected error occurred. Please try again.",
      });
    }
  }
);

export default router;
