import { Router, type IRouter, type Request, type Response } from "express";
import { randomUUID } from "crypto";
import { Resend } from "resend";
import { requireFeature } from "../middleware/licenseAuth";
import { logError } from "../lib/errorLogger";
import {
  saveAlert,
  markAlertEmailed,
  readAlerts,
  riskLevel,
  type RiskAlert,
} from "../lib/riskAlerts";
import { getCached } from "../lib/gstinCache";

const router: IRouter = Router();
const resend = new Resend(process.env["RESEND_API_KEY"]);

// ─── Types ───────────────────────────────────────────────────────────────────

interface RiskFactor {
  factor: string;
  detail: string;
  weight: number; // points added to score
}

interface CheckRiskBody {
  gstin?: string;
  filingPeriod?: string;
  supplierGSTINs?: string[];
  cancelledSuppliers?: string[];
  gstr1Turnover?: number;
  gstr3bTurnover?: number;
  itcClaimed?: number;
  itcFromCancelledSupplier?: number;
  lateFilings?: number;
  highValueUnverified?: Array<{ gstin: string; amount: number }>;
}

// ─── Scoring engine ──────────────────────────────────────────────────────────

function evaluateRisk(body: CheckRiskBody): { score: number; reasons: RiskFactor[] } {
  const reasons: RiskFactor[] = [];
  let score = 0;

  const clamp = (n: number, max: number) => Math.min(n, max);

  // 1. Supplier GSTIN inactive or cancelled ─────────────────────────────────
  const supplierGSTINs = body.supplierGSTINs ?? [];
  const cancelledSet = new Set(
    (body.cancelledSuppliers ?? []).map(g => g.toUpperCase().trim())
  );

  // Also check cache for registration status
  const cancelledFromCache: string[] = [];
  for (const gstin of supplierGSTINs) {
    const cached = getCached(gstin.toUpperCase().trim()) as Record<string, unknown> | null;
    if (cached) {
      const inner = (cached["data"] as Record<string, unknown>) ?? cached;
      const sts = (inner["sts"] as string ?? "").toLowerCase();
      if (sts === "cancelled" || sts === "inactive" || sts === "suspended") {
        cancelledFromCache.push(gstin);
      }
    }
  }
  const allCancelled = [
    ...supplierGSTINs.filter(g => cancelledSet.has(g.toUpperCase().trim())),
    ...cancelledFromCache,
  ];
  const uniqueCancelled = [...new Set(allCancelled)];

  if (uniqueCancelled.length > 0) {
    const w = clamp(uniqueCancelled.length * 12, 30);
    score += w;
    reasons.push({
      factor: "Cancelled/Inactive Supplier",
      detail: `${uniqueCancelled.length} supplier GSTIN(s) are cancelled or inactive: ${uniqueCancelled.slice(0, 3).join(", ")}${uniqueCancelled.length > 3 ? ` and ${uniqueCancelled.length - 3} more` : ""}.`,
      weight: w,
    });
  }

  // 2. ITC claimed from cancelled supplier ──────────────────────────────────
  const itcFromCancelled = body.itcFromCancelledSupplier ?? 0;
  if (itcFromCancelled > 0) {
    const w = clamp(Math.ceil(itcFromCancelled / 10000) + 20, 25);
    score += w;
    reasons.push({
      factor: "ITC from Cancelled Supplier",
      detail: `₹${itcFromCancelled.toLocaleString("en-IN")} ITC claimed from cancelled/inactive supplier(s). This is disallowed under Section 16(2) and may attract demand notices.`,
      weight: w,
    });
  } else if (uniqueCancelled.length > 0 && (body.itcClaimed ?? 0) > 0) {
    // ITC amount not specified but cancelled suppliers exist — flag as warning
    const w = 12;
    score += w;
    reasons.push({
      factor: "ITC Risk — Cancelled Supplier",
      detail: `ITC of ₹${(body.itcClaimed ?? 0).toLocaleString("en-IN")} claimed while ${uniqueCancelled.length} supplier(s) are cancelled. Verify ITC source breakdown.`,
      weight: w,
    });
  }

  // 3. GSTR-1 vs GSTR-3B mismatch > 10% ────────────────────────────────────
  const g1 = body.gstr1Turnover;
  const g3b = body.gstr3bTurnover;
  if (g1 !== undefined && g3b !== undefined && g1 > 0) {
    const mismatchPct = Math.abs(g1 - g3b) / Math.max(g1, g3b);
    if (mismatchPct > 0.1) {
      const w = clamp(Math.round(mismatchPct * 100), 20);
      score += w;
      reasons.push({
        factor: "GSTR-1 vs GSTR-3B Mismatch",
        detail: `Turnover mismatch of ${(mismatchPct * 100).toFixed(1)}% detected (GSTR-1: ₹${g1.toLocaleString("en-IN")}, GSTR-3B: ₹${g3b.toLocaleString("en-IN")}). Mismatches above 10% trigger GSTN scrutiny notices.`,
        weight: w,
      });
    }
  }

  // 4. Late filing history ───────────────────────────────────────────────────
  const lateFilings = body.lateFilings ?? 0;
  if (lateFilings >= 6) {
    const w = 15;
    score += w;
    reasons.push({
      factor: "Chronic Late Filing",
      detail: `${lateFilings} months of late filing detected. Chronic late filers are prioritised for GST audits and attract late fees under Section 47.`,
      weight: w,
    });
  } else if (lateFilings >= 3) {
    const w = 10;
    score += w;
    reasons.push({
      factor: "Late Filing History",
      detail: `${lateFilings} months of late GST filing on record. This increases scrutiny probability and late fee liability.`,
      weight: w,
    });
  } else if (lateFilings >= 1) {
    const w = 5;
    score += w;
    reasons.push({
      factor: "Occasional Late Filing",
      detail: `${lateFilings} month(s) with late filing. Occasional delays are lower risk but should be corrected.`,
      weight: w,
    });
  }

  // 5. High-value transactions with unverified GSTINs ───────────────────────
  const hvTxns = body.highValueUnverified ?? [];
  if (hvTxns.length > 0) {
    const totalHighValue = hvTxns.reduce((sum, t) => sum + t.amount, 0);
    const w = clamp(Math.ceil(hvTxns.length * 5), 20);
    score += w;
    reasons.push({
      factor: "High-Value Unverified Suppliers",
      detail: `${hvTxns.length} high-value transaction(s) totalling ₹${totalHighValue.toLocaleString("en-IN")} involve GSTINs not validated against GSTN records. Unverified GSTINs can result in ITC reversal.`,
      weight: w,
    });
  }

  return { score: Math.min(score, 100), reasons };
}

// ─── Email template ───────────────────────────────────────────────────────────

function buildAlertEmail(
  gstin: string,
  score: number,
  level: string,
  reasons: RiskFactor[],
  filingPeriod: string | null
): string {
  const colour =
    level === "CRITICAL"
      ? "#b91c1c"
      : level === "HIGH"
        ? "#c2410c"
        : "#b45309";

  const rows = reasons
    .map(
      r => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;vertical-align:top;">
        <span style="display:inline-block;background:${colour}1a;color:${colour};font-size:11px;font-weight:700;padding:2px 8px;border-radius:4px;margin-bottom:6px;">${r.factor}</span>
        <p style="margin:0;color:#374151;font-size:13px;line-height:1.5;">${r.detail}</p>
      </td>
      <td style="padding:10px 0 10px 16px;border-bottom:1px solid #f3f4f6;text-align:right;vertical-align:top;white-space:nowrap;">
        <span style="font-size:14px;font-weight:800;color:${colour};">+${r.weight} pts</span>
      </td>
    </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background:#fef2f2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <tr>
          <td style="background:${colour};border-radius:12px 12px 0 0;padding:32px 40px;">
            <p style="margin:0 0 4px 0;color:#ffffff;font-size:22px;font-weight:800;">⚠ GST Risk Alert</p>
            <p style="margin:0;color:rgba(255,255,255,0.8);font-size:14px;">GSTCopilot detected a ${level} risk filing — immediate review recommended</p>
          </td>
        </tr>

        <tr>
          <td style="background:#ffffff;padding:32px 40px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;background:#fef2f2;border:2px solid ${colour};border-radius:10px;">
              <tr>
                <td style="padding:20px 24px;">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td>
                        <p style="margin:0 0 4px 0;color:#6b7280;font-size:11px;text-transform:uppercase;font-weight:600;">GSTIN</p>
                        <p style="margin:0;color:#111827;font-size:16px;font-weight:700;font-family:'Courier New',monospace;">${gstin}</p>
                      </td>
                      <td style="text-align:right;">
                        <p style="margin:0 0 4px 0;color:#6b7280;font-size:11px;text-transform:uppercase;font-weight:600;">Risk Score</p>
                        <p style="margin:0;color:${colour};font-size:32px;font-weight:900;line-height:1;">${score}<span style="font-size:16px;font-weight:400;color:#6b7280;">/100</span></p>
                      </td>
                      <td style="text-align:right;padding-left:20px;">
                        <span style="background:${colour};color:#ffffff;font-size:13px;font-weight:700;padding:6px 14px;border-radius:6px;">${level}</span>
                      </td>
                    </tr>
                    ${filingPeriod ? `<tr><td colspan="3" style="padding-top:12px;"><p style="margin:0;color:#6b7280;font-size:13px;">Filing Period: <strong style="color:#111827;">${filingPeriod}</strong></p></td></tr>` : ""}
                  </table>
                </td>
              </tr>
            </table>

            <h3 style="margin:0 0 16px 0;color:#111827;font-size:15px;font-weight:700;">Risk Factors Detected</h3>
            <table width="100%" cellpadding="0" cellspacing="0">${rows}</table>

            <div style="margin-top:28px;background:#fffbeb;border-left:4px solid #f59e0b;padding:16px 20px;border-radius:0 8px 8px 0;">
              <p style="margin:0;color:#78350f;font-size:13px;line-height:1.6;"><strong>Action Required:</strong> Review the risk factors above before filing. Incorrect ITC claims or turnover mismatches can result in GST demand notices, interest under Section 50, and penalties under Section 73/74.</p>
            </div>
          </td>
        </tr>

        <tr>
          <td style="background:#f9fafb;border-radius:0 0 12px 12px;padding:20px 40px;text-align:center;border-top:1px solid #e5e7eb;">
            <p style="margin:0;color:#9ca3af;font-size:12px;">Sent by GSTCopilot Risk Monitor · © ${new Date().getFullYear()} GSTCopilot</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// ─── POST /api/check-risk ────────────────────────────────────────────────────

router.post(
  "/check-risk",
  requireFeature("gstin-validate"),
  (req: Request, res: Response) => {
    const body = req.body as CheckRiskBody;

    if (!body.gstin) {
      res.status(400).json({ error: "Field 'gstin' is required." });
      return;
    }

    const { score, reasons } = evaluateRisk(body);
    const level = riskLevel(score);

    // Persist every risk check result
    const alert: RiskAlert = {
      id: randomUUID(),
      gstin: body.gstin.toUpperCase().trim(),
      filingPeriod: body.filingPeriod ?? null,
      riskScore: score,
      level,
      reasons,
      emailSentTo: null,
      emailSentAt: null,
      createdAt: new Date().toISOString(),
    };
    saveAlert(alert);

    res.json({
      alertId: alert.id,
      gstin: alert.gstin,
      riskScore: score,
      level,
      requiresAction: score >= 70,
      recommendation:
        score >= 85
          ? "CRITICAL: Do not file without resolving all flagged issues. Consult a tax advisor immediately."
          : score >= 70
            ? "HIGH RISK: Review and correct all flagged items before filing to avoid demand notices."
            : score >= 40
              ? "MEDIUM RISK: Address warnings before filing. Filing is possible but corrections are strongly advised."
              : "LOW RISK: No critical issues found. Proceed to file with normal diligence.",
      reasons,
      plan: req.license?.plan,
    });
  }
);

// ─── POST /api/send-alert ─────────────────────────────────────────────────────

router.post(
  "/send-alert",
  requireFeature("gstin-validate"),
  async (req: Request, res: Response) => {
    const { alertId, email, gstin, riskScore, level, reasons, filingPeriod } = req.body as {
      alertId?: string;
      email?: string;
      gstin?: string;
      riskScore?: number;
      level?: string;
      reasons?: RiskFactor[];
      filingPeriod?: string;
    };

    if (!email) {
      res.status(400).json({ error: "Field 'email' is required — the CA's email address to alert." });
      return;
    }

    // Allow calling with just alertId (re-send a stored alert) or full payload
    let resolvedGSTIN = gstin;
    let resolvedScore = riskScore;
    let resolvedLevel = level;
    let resolvedReasons = reasons ?? [];
    let resolvedPeriod = filingPeriod ?? null;
    let resolvedAlertId = alertId;

    if (alertId && (!gstin || riskScore === undefined)) {
      const stored = readAlerts().find(a => a.id === alertId);
      if (!stored) {
        res.status(404).json({ error: `Alert ID '${alertId}' not found in risk-alerts.json.` });
        return;
      }
      resolvedGSTIN = stored.gstin;
      resolvedScore = stored.riskScore;
      resolvedLevel = stored.level;
      resolvedReasons = stored.reasons;
      resolvedPeriod = stored.filingPeriod;
    }

    if (!resolvedGSTIN || resolvedScore === undefined) {
      res.status(400).json({
        error:
          "Provide either 'alertId' (to resend a stored alert) or 'gstin' + 'riskScore' + 'level' + 'reasons'.",
      });
      return;
    }

    if (resolvedScore < 70) {
      res.status(422).json({
        error: `Risk score is ${resolvedScore} — email alerts are only sent for HIGH/CRITICAL risk (score ≥ 70).`,
        riskScore: resolvedScore,
        level: resolvedLevel,
      });
      return;
    }

    const html = buildAlertEmail(
      resolvedGSTIN,
      resolvedScore,
      resolvedLevel ?? "HIGH",
      resolvedReasons,
      resolvedPeriod
    );

    try {
      const result = await resend.emails.send({
        from: "onboarding@resend.dev",
        to: email,
        subject: `⚠ GST Risk Alert [${resolvedLevel}] — ${resolvedGSTIN} | Score: ${resolvedScore}/100`,
        html,
      });

      if (result.error) {
        throw new Error(result.error.message ?? "Resend returned an error");
      }

      const now = new Date().toISOString();

      // If we have an alertId, mark it as emailed in the store
      if (!resolvedAlertId) {
        // Caller sent raw data — persist a new alert entry
        const newAlert: RiskAlert = {
          id: randomUUID(),
          gstin: resolvedGSTIN,
          filingPeriod: resolvedPeriod,
          riskScore: resolvedScore,
          level: (resolvedLevel as RiskAlert["level"]) ?? "HIGH",
          reasons: resolvedReasons,
          emailSentTo: email,
          emailSentAt: now,
          createdAt: now,
        };
        saveAlert(newAlert);
        resolvedAlertId = newAlert.id;
      } else {
        markAlertEmailed(resolvedAlertId, email, now);
      }

      res.json({
        ok: true,
        alertId: resolvedAlertId,
        emailSentTo: email,
        emailSentAt: now,
        message: `Risk alert email sent to ${email} for GSTIN ${resolvedGSTIN} (score: ${resolvedScore}/100, level: ${resolvedLevel}).`,
      });
    } catch (err) {
      logError("send-alert", `Failed to send risk alert email to ${email}`, err);
      res.status(500).json({
        error: "Failed to send alert email. Logged to errors.json.",
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  }
);

// ─── GET /api/risk-alerts ─────────────────────────────────────────────────────

router.get("/risk-alerts", (_req: Request, res: Response) => {
  const alerts = readAlerts();
  const byCriticality = {
    CRITICAL: alerts.filter(a => a.level === "CRITICAL").length,
    HIGH: alerts.filter(a => a.level === "HIGH").length,
    MEDIUM: alerts.filter(a => a.level === "MEDIUM").length,
    LOW: alerts.filter(a => a.level === "LOW").length,
  };
  res.json({
    total: alerts.length,
    summary: byCriticality,
    alerts,
  });
});

export default router;
