import { Router, type IRouter, type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import axios from "axios";
import { checkEmailService } from "../lib/mailer";

const router: IRouter = Router();

// Simple liveness check
router.get("/healthz", (_req, res) => {
  res.json({ status: "ok" });
});

// Comprehensive health check — tests all services
router.get("/health", async (_req: Request, res: Response) => {
  const start = Date.now();
  const results: Record<string, { ok: boolean; message: string; latencyMs?: number }> = {};

  // 1. Database (licenses.json)
  try {
    const filePath = path.join(process.cwd(), "data", "licenses.json");
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    results["database"] = {
      ok: true,
      message: `licenses.json readable — ${Object.keys(parsed).length} license(s) stored`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("ENOENT")) {
      // File doesn't exist yet — not an error, just empty
      results["database"] = { ok: true, message: "licenses.json not yet created (no licenses)" };
    } else {
      results["database"] = { ok: false, message: `licenses.json error: ${msg}` };
    }
  }

  // 2. Email service (Resend)
  const emailCheck = await checkEmailService();
  results["email"] = emailCheck;

  // 3. GSTIN API
  const gstinKey = process.env["GSTINCHECK_API_KEY"];
  if (!gstinKey) {
    results["gstin_api"] = { ok: false, message: "GSTINCHECK_API_KEY not configured" };
  } else {
    const t = Date.now();
    try {
      // Ping with a well-known GSTIN — result doesn't matter, just that API is reachable
      await axios.get(
        `https://sheet.gstincheck.co.in/check/${gstinKey}/27AAPFU0939F1ZV`,
        { timeout: 8000 }
      );
      results["gstin_api"] = {
        ok: true,
        message: "GSTINcheck API reachable",
        latencyMs: Date.now() - t,
      };
    } catch {
      results["gstin_api"] = {
        ok: false,
        message: "GSTINcheck API not reachable",
        latencyMs: Date.now() - t,
      };
    }
  }

  // 4. Error log summary
  try {
    const errFile = path.join(process.cwd(), "data", "errors.json");
    const errs = JSON.parse(fs.readFileSync(errFile, "utf8")) as unknown[];
    const recent = (errs as Array<{ timestamp: string }>)
      .filter(e => Date.now() - new Date(e.timestamp).getTime() < 3600_000);
    results["error_log"] = {
      ok: recent.length < 10,
      message: `${errs.length} total errors logged — ${recent.length} in the last hour`,
    };
  } catch {
    results["error_log"] = { ok: true, message: "No errors logged yet" };
  }

  // 5. Failed emails summary
  try {
    const failFile = path.join(process.cwd(), "data", "failed-emails.json");
    const fails = JSON.parse(fs.readFileSync(failFile, "utf8")) as unknown[];
    results["failed_emails"] = {
      ok: fails.length === 0,
      message: fails.length === 0
        ? "No failed emails"
        : `${fails.length} failed email(s) pending retry — check data/failed-emails.json`,
    };
  } catch {
    results["failed_emails"] = { ok: true, message: "No failed emails" };
  }

  const allOk = Object.values(results).every(r => r.ok);

  res.status(allOk ? 200 : 207).json({
    status: allOk ? "healthy" : "degraded",
    checkedAt: new Date().toISOString(),
    totalLatencyMs: Date.now() - start,
    services: results,
  });
});

export default router;
