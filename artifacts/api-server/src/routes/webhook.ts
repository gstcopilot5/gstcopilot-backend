import { Router, type IRouter, type Request, type Response } from "express";
import crypto from "crypto";
import { saveLicense } from "../lib/licenses";
import { sendLicenseEmail } from "../lib/mailer";
import { planFromAmount, nextMonthReset } from "../lib/plans";
import { logError, saveWebhookError } from "../lib/errorLogger";

const router: IRouter = Router();

router.post("/webhook/razorpay", async (req: Request, res: Response) => {
  const secret = process.env["RAZORPAY_WEBHOOK_SECRET"];
  if (!secret) {
    res.status(500).json({ error: "RAZORPAY_WEBHOOK_SECRET not configured" });
    return;
  }

  const rawBody = req.body as Buffer;
  const receivedSig = (req.headers["x-razorpay-signature"] as string) ?? "";

  if (!receivedSig) {
    saveWebhookError(rawBody.toString("utf8"), "", "Missing x-razorpay-signature header");
    res.status(400).json({ error: "Missing x-razorpay-signature header" });
    return;
  }

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  if (expectedSig !== receivedSig) {
    req.log.warn("Invalid Razorpay webhook signature");
    saveWebhookError(rawBody.toString("utf8"), receivedSig, "Signature mismatch");
    logError("webhook", "Invalid Razorpay signature — possible spoofed request", {
      receivedSignature: receivedSig,
    });
    res.status(400).json({ error: "Invalid signature" });
    return;
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody.toString("utf8")) as Record<string, unknown>;
  } catch (err) {
    logError("webhook", "Invalid JSON in webhook body", err);
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }

  const event = payload["event"] as string;

  req.log.info({ fullPayload: payload }, "Razorpay webhook received");
  console.log("=== RAZORPAY WEBHOOK FULL PAYLOAD ===");
  console.log(JSON.stringify(payload, null, 2));
  console.log("=====================================");

  if (event !== "payment.captured" && event !== "order.paid") {
    res.json({ received: true, event });
    return;
  }

  try {
    const payloadData = payload["payload"] as Record<string, unknown>;
    const paymentEntity =
      (payloadData["payment"] as Record<string, unknown>)?.["entity"] as Record<string, unknown>;

    const email = (paymentEntity?.["email"] as string) || "";
    const paymentId = (paymentEntity?.["id"] as string) || "";
    const orderId = (paymentEntity?.["order_id"] as string) || "";
    const amount = (paymentEntity?.["amount"] as number) || 0;

    if (!email) {
      req.log.warn({ payload }, "No email found in Razorpay webhook payload");
      logError("webhook", "No customer email in webhook payload", { paymentId, orderId });
      res.status(400).json({ error: "No customer email in payload" });
      return;
    }

    const plan = planFromAmount(amount);
    const licenseKey = crypto.randomUUID();

    saveLicense({
      licenseKey,
      email,
      plan,
      paymentId,
      orderId,
      amount,
      checksUsed: 0,
      checksResetAt: plan !== "FREE" ? nextMonthReset() : "",
      createdAt: new Date().toISOString(),
    });

    // Send email — if it fails, the license is already saved so it can be manually resent
    try {
      await sendLicenseEmail(email, licenseKey);
      req.log.info({ email, licenseKey, paymentId, plan }, "License generated and emailed");
    } catch (emailErr) {
      req.log.error({ emailErr, email, licenseKey }, "Email failed — license saved, queued for retry");
      // License is saved; failed-emails.json already updated by sendLicenseEmail
      res.json({ received: true, licenseKey, plan, emailStatus: "failed_queued" });
      return;
    }

    res.json({ received: true, licenseKey, plan, emailStatus: "sent" });
  } catch (err) {
    req.log.error({ err }, "Failed to process webhook");
    logError("webhook", "Unhandled error processing payment webhook", err);
    res.status(500).json({ error: "Internal error processing payment" });
  }
});

export default router;
