import { Router, type IRouter, type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import axios from "axios";

const router: IRouter = Router();
const DATA = path.join(process.cwd(), "data");

function readJson<T>(filename: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA, filename), "utf8")) as T;
  } catch {
    return null;
  }
}

interface LicenseEntry {
  licenseKey: string;
  email: string;
  plan: string;
  paymentId: string;
  createdAt: string;
}

// Simple liveness probe
router.get("/healthz", (_req, res) => {
  res.json({ status: "ok" });
});

// Recent error log viewer
router.get("/errors", (_req: Request, res: Response) => {
  const errors = readJson<unknown[]>("errors.json") ?? [];
  res.json({
    total: errors.length,
    errors,
  });
});

// Full monitoring endpoint
router.get("/health", async (_req: Request, res: Response) => {
  const checkedAt = new Date().toISOString();

  // ── 1. Server status ──────────────────────────────────────────────────────
  const serverStatus = {
    up: true,
    uptimeSeconds: Math.floor(process.uptime()),
    nodeVersion: process.version,
    environment: process.env["NODE_ENV"] ?? "unknown",
  };

  // ── 2. licenses.json — readable + total count ─────────────────────────────
  let licensesReadable = false;
  let totalLicenses = 0;
  let licensesByPlan: Record<string, number> = {};
  let lastWebhookTimestamp: string | null = null;
  let lastWebhookPaymentId: string | null = null;
  let lastEmailTimestamp: string | null = null;
  let lastEmailTo: string | null = null;

  const licenses = readJson<Record<string, LicenseEntry>>("licenses.json");
  if (licenses !== null) {
    licensesReadable = true;
    const entries = Object.values(licenses);
    totalLicenses = entries.length;

    // Count by plan
    for (const e of entries) {
      licensesByPlan[e.plan] = (licensesByPlan[e.plan] ?? 0) + 1;
    }

    // Last successful webhook = most recent paid license (has paymentId)
    const paidEntries = entries
      .filter(e => e.paymentId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (paidEntries.length > 0) {
      lastWebhookTimestamp = paidEntries[0].createdAt;
      lastWebhookPaymentId = paidEntries[0].paymentId;
      // Email is sent right after webhook — use same timestamp
      lastEmailTimestamp = paidEntries[0].createdAt;
      lastEmailTo = paidEntries[0].email.replace(/(.{2}).*(@.*)/, "$1***$2"); // mask email
    }
  }

  // ── 3. Last successful Razorpay webhook ───────────────────────────────────
  const lastWebhook = lastWebhookTimestamp
    ? { timestamp: lastWebhookTimestamp, paymentId: lastWebhookPaymentId }
    : { timestamp: null, paymentId: null, note: "No paid webhooks processed yet" };

  // ── 4. Last successful email sent ─────────────────────────────────────────
  // Check failed-emails.json for any failures
  const failedEmails = readJson<unknown[]>("failed-emails.json") ?? [];
  const lastEmail = lastEmailTimestamp
    ? {
        timestamp: lastEmailTimestamp,
        to: lastEmailTo,
        failedEmailsQueued: failedEmails.length,
      }
    : {
        timestamp: null,
        failedEmailsQueued: failedEmails.length,
        note: "No emails sent yet",
      };

  // ── 5. GSTINcheck API responding ─────────────────────────────────────────
  const gstinKey = process.env["GSTINCHECK_API_KEY"];
  let gstinApi: { responding: boolean; latencyMs: number; note?: string };
  if (!gstinKey) {
    gstinApi = { responding: false, latencyMs: 0, note: "GSTINCHECK_API_KEY not configured" };
  } else {
    const t = Date.now();
    try {
      await axios.get(
        `https://sheet.gstincheck.co.in/check/${gstinKey}/27AAPFU0939F1ZV`,
        { timeout: 8000 }
      );
      gstinApi = { responding: true, latencyMs: Date.now() - t };
    } catch {
      gstinApi = { responding: false, latencyMs: Date.now() - t };
    }
  }

  // ── 6. Cache size ─────────────────────────────────────────────────────────
  const gstinCache = readJson<Record<string, unknown>>("gstin-cache.json") ?? {};
  const cacheSize = Object.keys(gstinCache).length;

  // ── 7. Total licenses issued ──────────────────────────────────────────────
  const licenseStats = {
    total: totalLicenses,
    byPlan: licensesByPlan,
    paid: (licensesByPlan["STARTER"] ?? 0) + (licensesByPlan["PRO"] ?? 0),
    free: licensesByPlan["FREE"] ?? 0,
  };

  // ── Overall health ────────────────────────────────────────────────────────
  const healthy = licensesReadable && gstinApi.responding;

  res.status(healthy ? 200 : 207).json({
    status: healthy ? "healthy" : "degraded",
    checkedAt,
    server: serverStatus,
    database: {
      ok: licensesReadable,
      readable: licensesReadable,
      file: "data/licenses.json",
      note: licensesReadable ? undefined : "File missing or unreadable",
    },
    lastWebhook,
    lastEmailSent: lastEmail,
    gstinApi,
    cache: {
      size: cacheSize,
      file: "data/gstin-cache.json",
      note: `${cacheSize} GSTIN result(s) cached`,
    },
    licenses: licenseStats,
  });
});

export default router;
