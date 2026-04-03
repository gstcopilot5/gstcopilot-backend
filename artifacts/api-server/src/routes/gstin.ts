import { Router, type IRouter, type Request, type Response } from "express";
import axios from "axios";
import { requireGstinCheck } from "../middleware/licenseAuth";
import { incrementCheckCount, getLicenseWithReset } from "../lib/licenses";
import { PLAN_CONFIGS } from "../lib/plans";
import { getCached, saveToCache } from "../lib/gstinCache";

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

      // 2. Not in cache — call GSTINcheck API, then cache the result
      const response = await axios.get(
        `https://sheet.gstincheck.co.in/check/${apiKey}/${gstin}`
      );
      saveToCache(gstin, response.data);
      req.log.info({ gstin }, "GSTIN result fetched from API and cached for 24 h");

      incrementCheckCount(license.licenseKey);
      const updated = getLicenseWithReset(license.licenseKey);
      const checksUsed = updated?.checksUsed ?? license.checksUsed + 1;
      const maxChecks = config.maxChecks;

      res.json({
        ...response.data,
        _cache: { hit: false },
        _usage: {
          plan: license.plan,
          checksUsed,
          maxChecks: maxChecks === -1 ? "unlimited" : maxChecks,
          checksRemaining: maxChecks === -1 ? "unlimited" : Math.max(0, maxChecks - checksUsed),
        },
      });
    } catch (err) {
      if (axios.isAxiosError(err)) {
        req.log.error(
          { response: err.response?.data, status: err.response?.status },
          "GSTINcheck API error"
        );
        res.status(500).json({ error: err.response?.data ?? err.message });
      } else {
        req.log.error({ err }, "Unexpected error");
        res.status(500).json({
          error: err instanceof Error ? err.message : "Unknown error",
        });
      }
    }
  }
);

export default router;
